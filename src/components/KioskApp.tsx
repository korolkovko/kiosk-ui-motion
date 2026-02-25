import { useState, useCallback, useEffect, useRef, useLayoutEffect } from 'react';
import { animate } from 'motion';
import { menuData } from '../data/menu';
import type { FocusColumn, OrderItem } from '../data/types';
import OrderPanel from './OrderPanel';
import Ticker from './Ticker';
import './KioskApp.css';

type Anim = ReturnType<typeof animate>;

const ITEM_COLORS = ['#c4956a', '#e85d3a', '#f5c518', '#3a7bd5', '#8b5e3c', '#6b88a4'];
const getItemColor = (i: number) => ITEM_COLORS[i % ITEM_COLORS.length];

const BG: Record<FocusColumn, string> = {
  categories: '#266ad6',
  items: '#000000',
  detail: '#000000',
  order: '#000000',
};

const DURATION = 0.2;
const POSTER_GAP = 36; // px gap between stacked posters (matches CSS)
const DETAIL_FOCUS_Y = 350; // px from kiosk top — fixed Y where focused item sits

// Motion.dev cubic-bezier equivalents of GSAP easings
const EASE_IN_OUT: [number, number, number, number] = [0.45, 0, 0.55, 1]; // power2.inOut
const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];     // power2.out
const EASE_IN: [number, number, number, number] = [0.55, 0, 1, 0.45];       // power2.in
const EASE_OUT_3: [number, number, number, number] = [0.33, 1, 0.68, 1];   // power3.out

/** Remove specific inline style properties from an element */
function clearInlineProps(el: HTMLElement, props: string): void {
  for (const prop of props.split(',')) {
    const p = prop.trim();
    if (p === 'transform') {
      // Motion.dev hybrid engine may use composite transform or individual CSS properties
      el.style.removeProperty('transform');
      el.style.removeProperty('translate');
      el.style.removeProperty('scale');
      el.style.removeProperty('rotate');
    } else {
      el.style.removeProperty(p);
    }
  }
}

export default function KioskApp() {
  const [focusColumn, setFocusColumn] = useState<FocusColumn>('categories');
  const [activeCategoryIndex, setActiveCategoryIndex] = useState(2);
  const [activeItemIndex, setActiveItemIndex] = useState(0);
  const [modifierValues, setModifierValues] = useState<number[]>([]);
  const [detailFocusIndex, setDetailFocusIndex] = useState(0);
  const [orderItems, setOrderItems] = useState<OrderItem[]>([
    { name: 'SANDWICH', price: 599, quantity: 1 },
  ]);

  const containerRef = useRef<HTMLDivElement>(null);
  // Captures categories-col rect before state change for manual FLIP
  const catColPrevRef = useRef<DOMRect | null>(null);
  const prevFocusRef = useRef<FocusColumn>('categories');
  const focusColumnRef = useRef<FocusColumn>('categories');
  focusColumnRef.current = focusColumn;
  // Captures items-col rect before state change for manual animation
  const itemsColPrevRef = useRef<{ left: number; width: number; height: number } | null>(null);
  // Captures grid cell rects before state change for poster stack animation (forward only)
  const gridCellRectsRef = useRef<DOMRect[]>([]);
  // Captures stack poster rects before state change for reverse animation (items → categories)
  const stackPosterRectsRef = useRef<DOMRect[]>([]);
  // Ref to the image stack element (items view) for scroll animation
  const imageStackRef = useRef<HTMLDivElement>(null);
  // Ref to the detail content column for scroll animation
  const detailContentRef = useRef<HTMLDivElement>(null);
  // Flag: first render in detail mode → animate from poster-visible to scrolled-up
  const detailInitialRef = useRef(false);
  // Captures items-col rect for detail-info scale animation (items → detail)
  const detailFromRectRef = useRef<DOMRect | null>(null);
  // Holds a DOM clone of kiosk-menu for dissolve animation (items → detail)
  const menuCloneRef = useRef<HTMLElement | null>(null);
  // Holds a DOM clone of detail-info for dissolve animation (detail → items)
  const detailCloneRef = useRef<HTMLElement | null>(null);
  // Captures detail-content y value before switching back to items
  const detailScrollYRef = useRef<number | null>(null);
  // Track current translateY values for detail-content and image-stack
  const detailContentYRef = useRef<number>(0);
  const imageStackYRef = useRef<number>(0);

  // Track all active animations so captureAndSwitch can stop them
  const activeAnimsRef = useRef<Anim[]>([]);

  /** Track an animation and auto-remove it when finished */
  const trackAnim = useCallback((anim: Anim): Anim => {
    activeAnimsRef.current.push(anim);
    anim.finished.then(() => {
      const idx = activeAnimsRef.current.indexOf(anim);
      if (idx !== -1) activeAnimsRef.current.splice(idx, 1);
    }).catch(() => {
      // Animation was stopped/cancelled — already handled
    });
    return anim;
  }, []);

  /** Cancel all tracked animations and clear the list.
   *  .cancel() reverts elements to pre-animation state AND rejects .finished,
   *  so stale .then() callbacks won't fire and clear styles set by new animations. */
  const stopAllAnims = useCallback((): void => {
    for (const anim of activeAnimsRef.current) {
      anim.cancel();
    }
    activeAnimsRef.current = [];
  }, []);

  const activeCategory = menuData[activeCategoryIndex];
  const activeItems = activeCategory.items;
  const activeItem = activeItems[activeItemIndex];
  const itemModifiers = activeItem?.modifiers || [];
  const detailRowCount = itemModifiers.length + 3; // poster + modifiers + ADD + DELETE

  // Set initial background
  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.style.backgroundColor = BG.categories;
    }
  }, []);

  // ─── Motion animation after DOM update ─────────────────────────────────────
  useLayoutEffect(() => {
    if (!containerRef.current) return;

    const prevFocus = prevFocusRef.current;
    const transitionHappened = prevFocus !== focusColumn;

    // Run only when a transition was captured
    if (!transitionHappened && !catColPrevRef.current && !itemsColPrevRef.current && gridCellRectsRef.current.length === 0 && stackPosterRectsRef.current.length === 0) return;

    const isItems = focusColumn === 'items';
    const isDetail = focusColumn === 'detail';
    const wasItems = prevFocus === 'items';
    const wasDetail = prevFocus === 'detail';
    prevFocusRef.current = focusColumn;

    const container = containerRef.current;

    // ── Transitions involving order column ─────────────────────────────────
    // Order is only reachable from detail — no layout change, just focus shift.
    if (focusColumn === 'order' || prevFocus === 'order') {
      return;
    }

    // ── Transition: items → detail ─────────────────────────────────────────
    if (isDetail && wasItems) {
      // Dissolve the menu clone (created before state change)
      if (menuCloneRef.current) {
        const clone = menuCloneRef.current;
        const a = animate(clone, { opacity: [1, 0] }, { duration: 0.12, ease: EASE_IN_OUT });
        trackAnim(a);
        a.finished.then(() => { clone.remove(); menuCloneRef.current = null; }).catch(() => {});
      }

      // Detail-info: scale from items-col position, grow from top-left corner
      const detailInfo = container.querySelector<HTMLElement>('.detail-info');
      if (detailInfo && detailFromRectRef.current) {
        const fromRect = detailFromRectRef.current;
        detailFromRectRef.current = null;
        const newRect = detailInfo.getBoundingClientRect();
        const dx = fromRect.left - newRect.left;
        const dy = fromRect.top - newRect.top;
        const scaleFrom = fromRect.width / newRect.width; // ~0.775 (620/800)

        detailInfo.style.transformOrigin = '0% 0%';
        const a = animate(detailInfo, {
          x: [dx, 0],
          y: [dy, 0],
          scale: [scaleFrom, 1],
          opacity: [0, 1],
        }, { duration: 0.25, ease: EASE_OUT });
        trackAnim(a);
        a.finished.then(() => { clearInlineProps(detailInfo, 'transform,opacity'); }).catch(() => {});
      } else if (detailInfo) {
        trackAnim(animate(detailInfo, { opacity: [0, 1] }, { duration: DURATION, ease: EASE_IN_OUT }));
      }

      // Modifier cards + actions: subtle fade-in (poster scroll reveals them)
      const modCards = container.querySelectorAll<HTMLElement>('.mod-card, .detail-action');
      if (modCards.length) {
        Array.from(modCards).forEach((el, i) => {
          trackAnim(animate(el, { opacity: [0, 1] }, {
            duration: 0.3,
            ease: EASE_OUT,
            delay: 0.15 + i * 0.04,
          }));
        });
      }
      return;
    }

    // ── Transition: detail → items ─────────────────────────────────────────
    if (isItems && wasDetail) {
      // Dissolve the detail-info clone (created before state change)
      if (detailCloneRef.current) {
        const clone = detailCloneRef.current;
        const a = animate(clone, { opacity: [1, 0] }, { duration: 0.25, ease: EASE_IN_OUT });
        trackAnim(a);
        a.finished.then(() => { clone.remove(); detailCloneRef.current = null; }).catch(() => {});
      }

      // kiosk-menu fades in
      const menu = container.querySelector<HTMLElement>('.kiosk-menu');
      if (menu) {
        const a = animate(menu, { opacity: [0, 1] }, { duration: 0.27, ease: EASE_IN });
        trackAnim(a);
        a.finished.then(() => { menu.style.removeProperty('opacity'); }).catch(() => {});
      }
      return;
    }

    // ── 1. Categories-col: Manual FLIP with transform-origin top left ──────
    const catColEl = container.querySelector<HTMLElement>('[data-flip-id="categories-col"]');
    if (catColEl && catColPrevRef.current) {
      const prevRect = catColPrevRef.current;
      catColPrevRef.current = null;

      const newRect = catColEl.getBoundingClientRect();
      const dx = prevRect.left - newRect.left;
      const dy = prevRect.top - newRect.top;
      const scaleFromX = prevRect.width / newRect.width;
      const scaleFromY = prevRect.height / newRect.height;

      catColEl.style.transformOrigin = 'top left';

      if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5 || Math.abs(scaleFromX - 1) > 0.01 || Math.abs(scaleFromY - 1) > 0.01) {
        const a = animate(catColEl, {
          x: [dx, 0],
          y: [dy, 0],
          scaleX: [scaleFromX, 1],
          scaleY: [scaleFromY, 1],
        }, { duration: DURATION, ease: EASE_IN_OUT });
        trackAnim(a);
        a.finished.then(() => { clearInlineProps(catColEl, 'transform'); }).catch(() => {});
      }
    }

    // ── 2. Items-col: decoupled x (fast) + scaleX (normal) ─────────────────
    //
    //  Why not FLIP for items-col:
    //  FLIP applies translateX + scaleX simultaneously. Mathematically, with any
    //  transformOrigin the visual result is identical — both edges move, looking
    //  like "grows from center". To achieve true "grows from top left" we must
    //  decouple the animations: position snaps quickly to final right edge, then
    //  only the left edge grows at normal speed.
    //
    const itemsColEl = container.querySelector<HTMLElement>('[data-flip-id="items-col"]');
    if (itemsColEl && itemsColPrevRef.current) {
      const prev = itemsColPrevRef.current;
      itemsColPrevRef.current = null;

      const newRect = itemsColEl.getBoundingClientRect();
      const scaleFromX = prev.width  / newRect.width;
      const scaleFromY = prev.height / newRect.height;

      // Anchor at top-right: right edge snaps to final position quickly,
      // then left and bottom edges grow outward.
      const dx = (prev.left + prev.width) - (newRect.left + newRect.width);

      itemsColEl.style.transformOrigin = '100% 0%';

      // Position + Scale combined — all at same duration/ease
      if (Math.abs(dx) > 0.5 || Math.abs(scaleFromX - 1) > 0.01 || Math.abs(scaleFromY - 1) > 0.01) {
        trackAnim(animate(itemsColEl, {
          x: [dx, 0],
          scaleX: [scaleFromX, 1],
          scaleY: [scaleFromY, 1],
        }, { duration: DURATION, ease: EASE_IN_OUT }));
      }
    }

    // ── 3. Background color ────────────────────────────────────────────────
    trackAnim(animate(container, {
      backgroundColor: BG[focusColumn],
    }, { duration: DURATION, ease: EASE_IN_OUT }));

    // ── 4. Opacity — explicit from/to values ───────────────────────────────
    //
    //  Keyframe arrays [from, to] ignore any existing inline styles entirely —
    //  both FROM and TO are explicit, so animations are always predictable.
    //
    if (isItems) {
      // Non-active categories: full opacity → dimmed
      const dimmedCats = container.querySelectorAll<HTMLElement>('.category-item--dimmed');
      if (dimmedCats.length) {
        for (const el of dimmedCats) {
          trackAnim(animate(el, { opacity: [1, 0.4] }, { duration: DURATION, ease: EASE_IN_OUT }));
        }
      }

      // Item rows: were dimmed (compact view) → now full opacity
      const itemRows = container.querySelectorAll<HTMLElement>('.item-row');
      if (itemRows.length) {
        for (const el of itemRows) {
          trackAnim(animate(el, { opacity: [0.4, 1] }, { duration: DURATION, ease: EASE_IN_OUT }));
        }
      }
    } else {
      // Going back to categories: non-active categories undim
      const catItems = container.querySelectorAll<HTMLElement>('.category-item:not(.category-item--active)');
      if (catItems.length) {
        for (const el of catItems) {
          trackAnim(animate(el, { opacity: [wasItems ? 0.4 : 1, 1] }, { duration: DURATION, ease: EASE_IN_OUT }));
        }
      }

      // Item rows: now in compact view → dim them
      const itemRowsDimmed = container.querySelectorAll<HTMLElement>('.item-row--dimmed');
      if (itemRowsDimmed.length) {
        for (const el of itemRowsDimmed) {
          trackAnim(animate(el, { opacity: [1, 0.4] }, { duration: DURATION, ease: EASE_IN_OUT }));
        }
      }
    }

    // ── 5. Poster stack: animate every poster from its grid cell position ────
    //
    //  Each poster in the vertical stack animates from its corresponding grid
    //  cell (captured before the state change) to its natural position in the
    //  stack. Pure CSS transforms (x, y, scaleX, scaleY) leave document flow
    //  untouched — no explicit width/height overrides.
    //
    //  Only forward (categories → items). Reverse is handled in section 6.
    //
    if (isItems && gridCellRectsRef.current.length > 0) {
      const stackEl = container.querySelector<HTMLElement>('.image-stack');
      if (stackEl) {
        const gridRects = gridCellRectsRef.current;
        gridCellRectsRef.current = [];

        const posterEls = Array.from(stackEl.querySelectorAll<HTMLElement>('.image-placeholder'));
        for (let i = 0; i < posterEls.length; i++) {
          const posterEl = posterEls[i];
          const gridRect = gridRects[i];
          if (!gridRect) continue; // no corresponding grid cell → skip

          const newRect = posterEl.getBoundingClientRect();
          const scaleFromX = gridRect.width  / newRect.width;
          const scaleFromY = gridRect.height / newRect.height;
          const dx = gridRect.left - newRect.left;
          const dy = gridRect.top  - newRect.top;

          posterEl.style.transformOrigin = '0% 0%';
          trackAnim(animate(posterEl, {
            x: [dx, 0],
            y: [dy, 0],
            scaleX: [scaleFromX, 1],
            scaleY: [scaleFromY, 1],
          }, { duration: DURATION * 2, ease: EASE_OUT_3 }));
        }
      }
    }

    // ── 6. Grid cells: animate back from stack positions to grid ─────────────
    //
    //  Reverse of section 5. Each grid cell (.image-cell wrapper) starts at
    //  the visual position/size of its corresponding stack poster and shrinks
    //  to its natural grid position/size. Animating the wrapper (not the inner
    //  .image-placeholder) avoids overflow:hidden clipping mid-animation.
    //  overflow:visible is set temporarily and restored on completion.
    //
    if (!isItems && !isDetail && stackPosterRectsRef.current.length > 0) {
      const stackRects = stackPosterRectsRef.current;
      stackPosterRectsRef.current = [];

      const gridCellEls = Array.from(container.querySelectorAll<HTMLElement>('.image-cell'));
      for (let i = 0; i < gridCellEls.length; i++) {
        const cellEl = gridCellEls[i];
        const stackRect = stackRects[i];
        if (!stackRect) continue; // no corresponding stack poster → skip

        const newRect = cellEl.getBoundingClientRect();
        const scaleFromX = stackRect.width  / newRect.width;
        const scaleFromY = stackRect.height / newRect.height;
        const dx = stackRect.left - newRect.left;
        const dy = stackRect.top  - newRect.top;

        cellEl.style.transformOrigin = '0% 0%';
        cellEl.style.overflow = 'visible';

        const a = animate(cellEl, {
          x: [dx, 0],
          y: [dy, 0],
          scaleX: [scaleFromX, 1],
          scaleY: [scaleFromY, 1],
        }, { duration: DURATION * 2, ease: EASE_OUT_3 });
        trackAnim(a);
        a.finished.then(() => {
          clearInlineProps(cellEl, 'transform');
          cellEl.style.removeProperty('overflow');
        }).catch(() => {});
      }
    }
  }, [focusColumn, trackAnim]);

  // ─── Stack scroll: keep active poster at the top ───────────────────────────
  useLayoutEffect(() => {
    if (focusColumn !== 'items' || !imageStackRef.current) return;
    const stack = imageStackRef.current;
    const firstPoster = stack.querySelector<HTMLElement>('.image-placeholder');
    if (!firstPoster) return;
    // offsetHeight = CSS layout height, unaffected by CSS transforms
    const posterHeight = firstPoster.offsetHeight;
    const targetY = -activeItemIndex * (posterHeight + POSTER_GAP);

    // Returning from detail: animate stack from detail-content's scroll position
    // detailScrollY is relative to the poster-at-rest position, so offset by targetY
    if (detailScrollYRef.current !== null) {
      const fromY = targetY + detailScrollYRef.current;
      detailScrollYRef.current = null;
      const a = animate(stack, { y: [fromY, targetY] }, { duration: 0.5, ease: EASE_OUT });
      trackAnim(a);
      a.finished.then(() => { imageStackYRef.current = targetY; }).catch(() => {});
    } else {
      const a = animate(stack, { y: targetY }, { duration: DURATION, ease: EASE_IN_OUT });
      trackAnim(a);
      a.finished.then(() => { imageStackYRef.current = targetY; }).catch(() => {});
    }
  }, [activeItemIndex, focusColumn, trackAnim]);

  // ─── Detail scroll: keep focused item at DETAIL_FOCUS_Y ────────────────────
  useLayoutEffect(() => {
    if (focusColumn !== 'detail' || !detailContentRef.current) return;
    const content = detailContentRef.current;

    // Index 0 = poster — scroll back to show poster at top
    if (detailFocusIndex === 0) {
      const a = animate(content, { y: 0 }, { duration: DURATION, ease: EASE_IN_OUT });
      trackAnim(a);
      a.finished.then(() => { detailContentYRef.current = 0; }).catch(() => {});
      return;
    }

    // Indices 1+ map to mod-cards and detail-actions (offset by -1)
    const focusableItems = content.querySelectorAll<HTMLElement>('.mod-card, .detail-action');
    const focusedEl = focusableItems[detailFocusIndex - 1];
    if (!focusedEl) return;

    // offsetTop is relative to detail-content (position:relative offset parent)
    // kiosk-images adds 20px padding-top above detail-content
    const targetY = DETAIL_FOCUS_Y - 20 - focusedEl.offsetTop;

    if (detailInitialRef.current) {
      // First render in detail mode — smooth scroll from poster-visible to scrolled-up
      const a = animate(content, { y: [0, targetY] }, { duration: 0.5, ease: EASE_OUT });
      trackAnim(a);
      a.finished.then(() => { detailContentYRef.current = targetY; }).catch(() => {});
      detailInitialRef.current = false;
    } else {
      const a = animate(content, { y: targetY }, { duration: DURATION, ease: EASE_IN_OUT });
      trackAnim(a);
      a.finished.then(() => { detailContentYRef.current = targetY; }).catch(() => {});
    }
  }, [detailFocusIndex, focusColumn, trackAnim]);

  // ─── Capture state BEFORE state change, then switch ────────────────────────
  const captureAndSwitch = useCallback((newFocus: FocusColumn) => {
    if (!containerRef.current) return;

    const container = containerRef.current;
    const currentFocus = focusColumnRef.current;

    const catCol = container.querySelector<HTMLElement>('[data-flip-id="categories-col"]');
    const itemsColEl = container.querySelector<HTMLElement>('[data-flip-id="items-col"]');
    const catItems = container.querySelectorAll<HTMLElement>('.category-item');
    const itemRows = container.querySelectorAll<HTMLElement>('.item-row');

    // Cancel ALL running animations — reverts to pre-animation state
    stopAllAnims();

    // .cancel() reverts backgroundColor to pre-animation value, but CSS doesn't
    // define it — set it explicitly to the correct color for the current state.
    container.style.backgroundColor = BG[currentFocus];

    // Restore grid cell styles
    const gridCellEls = container.querySelectorAll<HTMLElement>('.image-cell');
    for (const el of gridCellEls) {
      clearInlineProps(el, 'transform');
      el.style.removeProperty('overflow');
    }

    // Remove leftover menu clone (if user switches before dissolve finishes)
    if (menuCloneRef.current) {
      menuCloneRef.current.remove();
      menuCloneRef.current = null;
    }
    // Remove leftover detail clone (if user switches before dissolve finishes)
    if (detailCloneRef.current) {
      detailCloneRef.current.remove();
      detailCloneRef.current = null;
    }

    // Clear leftover inline styles so transitions start from a known state
    if (catCol) clearInlineProps(catCol, 'transform');
    if (itemsColEl) clearInlineProps(itemsColEl, 'transform');
    for (const el of catItems) el.style.removeProperty('opacity');
    for (const el of itemRows) el.style.removeProperty('opacity');
    const detailInfo = container.querySelector<HTMLElement>('.detail-info');
    const menu = container.querySelector<HTMLElement>('.kiosk-menu');
    const modCards = container.querySelectorAll<HTMLElement>('.mod-card, .detail-action');
    if (detailInfo) clearInlineProps(detailInfo, 'transform,opacity');
    if (menu) menu.style.removeProperty('opacity');
    for (const el of modCards) clearInlineProps(el, 'transform,opacity');

    // Capture FLIP and rect states only for categories ↔ items transitions
    const isCatItemsTransition =
      (currentFocus === 'categories' || currentFocus === 'items') &&
      (newFocus === 'categories' || newFocus === 'items');

    if (isCatItemsTransition) {
      // Capture categories-col rect from clean layout for manual FLIP
      if (catCol) catColPrevRef.current = catCol.getBoundingClientRect();

      // Capture items-col rect from clean layout for manual animation
      if (itemsColEl) {
        const rect = itemsColEl.getBoundingClientRect();
        itemsColPrevRef.current = { left: rect.left, width: rect.width, height: rect.height };
      }
    }

    // Capture ALL grid cell rects when entering items view from categories.
    // Each poster in the stack animates from its corresponding grid cell.
    if (newFocus === 'items' && currentFocus === 'categories') {
      const gridCells = container.querySelectorAll<HTMLElement>('.image-cell .image-placeholder');
      gridCellRectsRef.current = Array.from(gridCells).map(el => el.getBoundingClientRect());
    }

    // Capture items-col rect for detail-info scale animation (items → detail)
    // Also clone .kiosk-menu so we can dissolve it after React unmounts the original
    if (newFocus === 'detail' && currentFocus === 'items') {
      if (itemsColEl) {
        detailFromRectRef.current = itemsColEl.getBoundingClientRect();
      }
      const menuEl = container.querySelector<HTMLElement>('.kiosk-menu');
      if (menuEl) {
        const clone = menuEl.cloneNode(true) as HTMLElement;
        const rect = menuEl.getBoundingClientRect();
        const containerRect = container.getBoundingClientRect();
        clone.style.position = 'absolute';
        clone.style.left = `${rect.left - containerRect.left}px`;
        clone.style.top = `${rect.top - containerRect.top}px`;
        clone.style.width = `${rect.width}px`;
        clone.style.pointerEvents = 'none';
        clone.style.zIndex = '1';
        container.appendChild(clone);
        menuCloneRef.current = clone;
      }
    }

    // Capture detail-info clone and scroll Y when going back to items from detail
    if (newFocus === 'items' && currentFocus === 'detail') {
      const detailInfoEl = container.querySelector<HTMLElement>('.detail-info');
      if (detailInfoEl) {
        const clone = detailInfoEl.cloneNode(true) as HTMLElement;
        const rect = detailInfoEl.getBoundingClientRect();
        const containerRect = container.getBoundingClientRect();
        clone.style.position = 'absolute';
        clone.style.left = `${rect.left - containerRect.left}px`;
        clone.style.top = `${rect.top - containerRect.top}px`;
        clone.style.width = `${rect.width}px`;
        clone.style.pointerEvents = 'none';
        clone.style.zIndex = '1';
        container.appendChild(clone);
        detailCloneRef.current = clone;
      }
      // Capture current scroll Y of detail-content so stack can animate from it
      detailScrollYRef.current = detailContentYRef.current;
    }

    // Capture ALL stack poster rects when leaving items view to categories.
    // Reset stack scroll first so rects are at natural (unscrolled) positions —
    // the grid doesn't remember which item was active, so always animate from y=0.
    if (newFocus === 'categories' && currentFocus === 'items' && imageStackRef.current) {
      imageStackRef.current.style.transform = 'translateY(0px)';
      imageStackYRef.current = 0;
      const stackPosterEls = imageStackRef.current.querySelectorAll<HTMLElement>('.image-placeholder');
      stackPosterRectsRef.current = Array.from(stackPosterEls).map(el => el.getBoundingClientRect());
    }

    setFocusColumn(newFocus);
  }, [stopAllAnims]);

  // ─── Order handlers ─────────────────────────────────────────────────────────
  const handleAddToOrder = useCallback(() => {
    if (!activeItem) return;
    setOrderItems(prev => {
      const existing = prev.find(o => o.name === activeItem.name);
      if (existing) {
        return prev.map(o =>
          o.name === activeItem.name ? { ...o, quantity: o.quantity + 1 } : o
        );
      }
      return [...prev, { name: activeItem.name, price: activeItem.price, quantity: 1 }];
    });
  }, [activeItem]);

  const handleDeleteFromOrder = useCallback(() => {
    if (!activeItem) return;
    setOrderItems(prev => {
      const existing = prev.find(o => o.name === activeItem.name);
      if (!existing) return prev;
      if (existing.quantity > 1) {
        return prev.map(o =>
          o.name === activeItem.name ? { ...o, quantity: o.quantity - 1 } : o
        );
      }
      return prev.filter(o => o.name !== activeItem.name);
    });
  }, [activeItem]);

  // ─── Enter detail: init modifier values ─────────────────────────────────────
  const enterDetail = useCallback(() => {
    const mods = activeItem?.modifiers || [];
    setModifierValues(mods.map(m => m.default));
    setDetailFocusIndex(1);
    detailInitialRef.current = true;
    captureAndSwitch('detail');
  }, [activeItem, captureAndSwitch]);

  // ─── Keyboard navigation ──────────────────────────────────────────────────
  // Linear: categories → items → detail → order (no wrap)
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      // ── Order view ──
      if (focusColumn === 'order') {
        switch (e.key) {
          case 'ArrowLeft':
            // order → detail (detail layout already showing, just move focus)
            setFocusColumn('detail');
            break;
        }
        return;
      }

      // ── Detail view ──
      if (focusColumn === 'detail') {
        switch (e.key) {
          case 'ArrowRight':
            // detail → order
            setFocusColumn('order');
            break;
          case 'ArrowLeft':
            captureAndSwitch('items');
            break;
          case 'ArrowDown':
            setDetailFocusIndex(p => (p + 1) % detailRowCount);
            break;
          case 'ArrowUp':
            setDetailFocusIndex(p => (p - 1 + detailRowCount) % detailRowCount);
            break;
          case 'Enter': {
            const modIdx = detailFocusIndex - 1; // 0 = poster, 1..n = modifiers
            if (modIdx >= 0 && modIdx < itemModifiers.length) {
              setModifierValues(prev => {
                const next = [...prev];
                const mod = itemModifiers[modIdx];
                next[modIdx] = (next[modIdx] + 1) % mod.values.length;
                return next;
              });
            } else if (detailFocusIndex === itemModifiers.length + 1) {
              handleAddToOrder();
            } else if (detailFocusIndex === itemModifiers.length + 2) {
              handleDeleteFromOrder();
            }
            break;
          }
          case '+':
          case '=': {
            const modIdx = detailFocusIndex - 1;
            if (modIdx >= 0 && modIdx < itemModifiers.length) {
              setModifierValues(prev => {
                const next = [...prev];
                const mod = itemModifiers[modIdx];
                next[modIdx] = Math.min(next[modIdx] + 1, mod.values.length - 1);
                return next;
              });
            }
            break;
          }
          case '-': {
            const modIdx = detailFocusIndex - 1;
            if (modIdx >= 0 && modIdx < itemModifiers.length) {
              setModifierValues(prev => {
                const next = [...prev];
                next[modIdx] = Math.max(next[modIdx] - 1, 0);
                return next;
              });
            }
            break;
          }
        }
        return;
      }

      // ── Categories / Items views ──
      switch (e.key) {
        case 'ArrowRight':
          if (focusColumn === 'categories') {
            captureAndSwitch('items');
            setActiveItemIndex(0);
          } else if (focusColumn === 'items') {
            enterDetail();
          }
          break;
        case 'ArrowLeft':
          if (focusColumn === 'items') {
            captureAndSwitch('categories');
          }
          // categories + ArrowLeft = nothing
          break;
        case 'ArrowDown':
          if (focusColumn === 'categories') {
            setActiveCategoryIndex((p) => (p + 1) % menuData.length);
            setActiveItemIndex(0);
          } else {
            setActiveItemIndex((p) => (p + 1) % activeItems.length);
          }
          break;
        case 'ArrowUp':
          if (focusColumn === 'categories') {
            setActiveCategoryIndex((p) => (p - 1 + menuData.length) % menuData.length);
            setActiveItemIndex(0);
          } else {
            setActiveItemIndex((p) => (p - 1 + activeItems.length) % activeItems.length);
          }
          break;
      }
    },
    [focusColumn, activeItems.length, captureAndSwitch, enterDetail, detailRowCount, itemModifiers, detailFocusIndex, handleAddToOrder, handleDeleteFromOrder]
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  const isCategoriesFocused = focusColumn === 'categories';
  const isItemsFocused = focusColumn === 'items';
  const isDetailView = focusColumn === 'detail' || focusColumn === 'order';
  const isDetailFocused = focusColumn === 'detail';
  const isOrderFocused = focusColumn === 'order';

  return (
    <div className="kiosk" ref={containerRef}>

      {/* ── Left panel: menu OR detail info ── */}
      {isDetailView ? (
        <div className="detail-info">
          <div className="detail-title">{activeItem.name}</div>
          {activeItem.mods && activeItem.mods.length > 0 && (
            <div className="detail-mods">
              {activeItem.mods.map((mod, mi) => (
                <span key={mod}>
                  {mi > 0 && <span className="detail-mods-sep">·</span>}
                  {mod}
                </span>
              ))}
            </div>
          )}
          <div className="detail-description">
            {itemModifiers.map((mod, i) => (
              <div key={mod.name} className="detail-description-line">
                {mod.name.toLowerCase()} {mod.values[modifierValues[i]]}
              </div>
            ))}
            {activeItem.description && (
              <p className="detail-description-text">{activeItem.description}</p>
            )}
          </div>
        </div>
      ) : (
        <div className="kiosk-menu">
          {/* Categories column — manual FLIP scales this as a WHOLE BLOCK */}
          <div
            className={`kiosk-categories ${isCategoriesFocused ? 'kiosk-categories--focused' : 'kiosk-categories--compact'}`}
            data-flip-id="categories-col"
          >
            {menuData.map((cat, index) => {
              const isActive = index === activeCategoryIndex;
              return (
                <div
                  key={cat.id}
                  className={[
                    'category-item',
                    // Red background only in categories view — in items view the
                    // active category is indicated by full opacity only (Figma spec)
                    isActive && isCategoriesFocused && 'category-item--active',
                    !isActive && !isCategoriesFocused && 'category-item--dimmed',
                  ].filter(Boolean).join(' ')}
                >
                  <span className="category-name">{cat.name}</span>
                </div>
              );
            })}
          </div>

          {/* Items column — manual animation (decoupled x + scaleX) */}
          <div
            className={`kiosk-items ${isItemsFocused ? 'kiosk-items--focused' : 'kiosk-items--compact'}`}
            data-flip-id="items-col"
          >
            {activeItems.map((item, index) => {
              const isActive = index === activeItemIndex && isItemsFocused;
              return (
                <div
                  key={item.id}
                  className={[
                    'item-row',
                    isActive && 'item-row--active',
                    !isItemsFocused && 'item-row--dimmed',
                  ].filter(Boolean).join(' ')}
                >
                  <div className="item-main">
                    <span className="item-name">{item.name}</span>
                    {isActive && item.mods && item.mods.length > 0 && (
                      <div className="item-mods">
                        {item.mods.map((mod, mi) => (
                          <span key={mod} className="item-mod">
                            {mi > 0 && <span className="item-mod-sep"> ∙ </span>}
                            {mod}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  {isItemsFocused && (
                    <div className={`item-price ${isActive ? 'item-price--active' : ''}`}>
                      <span className="item-price-value">{item.price}</span>
                      <span className="item-price-currency">₽</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Images / Detail content ── */}
      <div
        className={`kiosk-images ${isDetailView ? 'kiosk-images--detail' : isItemsFocused ? 'kiosk-images--single' : 'kiosk-images--grid'}`}
      >
        {isDetailView ? (
          <div className="detail-content" ref={detailContentRef}>
            <div
              className="image-placeholder"
              style={{ backgroundColor: getItemColor(activeItemIndex) }}
            >
              {activeItem.video ? (
                <video src={activeItem.video} className="image-media" autoPlay loop muted playsInline />
              ) : activeItem.image ? (
                <img src={activeItem.image} alt={activeItem.name} className="image-media" />
              ) : null}
            </div>

            {/* Modifier cards */}
            {itemModifiers.map((mod, i) => {
              const isFocused = isDetailFocused && i + 1 === detailFocusIndex;
              return (
                <div
                  key={mod.name}
                  className={`mod-card ${isFocused ? 'mod-card--focused' : 'mod-card--unfocused'}`}
                >
                  <div className="mod-card-title">
                    {mod.name} {mod.values[modifierValues[i]]}
                  </div>
                  <div className="mod-bar">
                    {mod.values.map((_, segIdx) => (
                      <div
                        key={segIdx}
                        className={`mod-segment ${segIdx <= modifierValues[i] ? 'mod-segment--filled' : 'mod-segment--empty'}`}
                      />
                    ))}
                  </div>
                </div>
              );
            })}

            {/* Action buttons */}
            <div
              className={`detail-action ${isDetailFocused && detailFocusIndex === itemModifiers.length + 1 ? 'detail-action--focused' : ''}`}
            >
              <span className="detail-action-label">ADD</span>
              <div className="detail-action-price">
                <span className="detail-action-price-value">{activeItem.price}</span>
                <span className="detail-action-price-currency">₽</span>
              </div>
            </div>
            <div
              className={`detail-action ${isDetailFocused && detailFocusIndex === itemModifiers.length + 2 ? 'detail-action--focused' : ''}`}
            >
              <span className="detail-action-label">DELETE</span>
            </div>
          </div>
        ) : isItemsFocused ? (
          /* Vertical stack — active poster at top, others peeking below */
          <div className="image-stack" ref={imageStackRef}>
            {activeItems.map((item, i) => (
              <div
                key={item.id}
                className="image-placeholder"
                style={{ backgroundColor: getItemColor(i) }}
              >
                {item.video ? (
                  <video src={item.video} className="image-media" autoPlay loop muted playsInline />
                ) : item.image ? (
                  <img src={item.image} alt={item.name} className="image-media" />
                ) : null}
              </div>
            ))}
          </div>
        ) : (
          <div className="image-grid">
            {[...Array(6)].map((_, i) => {
              const item = activeItems[i];
              return (
                <div key={i} className="image-cell">
                  <div
                    className="image-placeholder"
                    style={{ backgroundColor: item ? getItemColor(i) : '#222' }}
                  >
                    {item?.video ? (
                      <video src={item.video} className="image-media" autoPlay loop muted playsInline />
                    ) : item?.image ? (
                      <img src={item.image} alt={item.name} className="image-media" />
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── Order ── */}
      <div className="kiosk-order">
        <OrderPanel items={orderItems} isFocused={isOrderFocused} />
      </div>

      <Ticker />
    </div>
  );
}
