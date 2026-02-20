import { useState, useCallback, useEffect, useRef, useLayoutEffect } from 'react';
import gsap from 'gsap';
import { Flip } from 'gsap/Flip';
import { menuData } from '../data/menu';
import type { FocusColumn, OrderItem } from '../data/types';
import OrderPanel from './OrderPanel';
import Ticker from './Ticker';
import './KioskApp.css';

gsap.registerPlugin(Flip);

const ITEM_COLORS = ['#c4956a', '#e85d3a', '#f5c518', '#3a7bd5', '#8b5e3c', '#6b88a4'];
const getItemColor = (i: number) => ITEM_COLORS[i % ITEM_COLORS.length];

const BG: Record<FocusColumn, string> = {
  categories: '#266ad6',
  items: '#000000',
};

const DURATION = 0.2;
const EASE = 'power2.inOut';

export default function KioskApp() {
  const [focusColumn, setFocusColumn] = useState<FocusColumn>('categories');
  const [activeCategoryIndex, setActiveCategoryIndex] = useState(2);
  const [activeItemIndex, setActiveItemIndex] = useState(0);
  const [orderItems] = useState<OrderItem[]>([
    { name: 'SANDWICH', price: 599, quantity: 1 },
  ]);

  const containerRef = useRef<HTMLDivElement>(null);
  const flipStateRef = useRef<Flip.FlipState | null>(null);
  const prevFocusRef = useRef<FocusColumn>('categories');
  // Captures items-col rect before state change for manual animation
  const itemsColPrevRef = useRef<{ left: number; width: number; height: number } | null>(null);
  // Captures poster rect before state change for manual animation (forward only)
  const posterPrevRef = useRef<{ left: number; top: number; width: number; height: number } | null>(null);

  // Set initial background
  useEffect(() => {
    if (containerRef.current) {
      gsap.set(containerRef.current, { backgroundColor: BG.categories });
    }
  }, []);

  // ─── GSAP animation after DOM update ──────────────────────────────────────
  useLayoutEffect(() => {
    if (!containerRef.current) return;
    // Run only when a transition was captured
    if (!flipStateRef.current && !itemsColPrevRef.current && !posterPrevRef.current) return;

    const isItems = focusColumn === 'items';
    const wasItems = prevFocusRef.current === 'items';
    prevFocusRef.current = focusColumn;

    const container = containerRef.current;
    const tl = gsap.timeline();

    // ── 1. Categories-col: FLIP with transform-origin top left ───────────
    if (flipStateRef.current) {
      const state = flipStateRef.current;
      flipStateRef.current = null;

      const catCol = container.querySelector('[data-flip-id="categories-col"]');
      if (catCol) gsap.set(catCol, { transformOrigin: 'top left' });

      const flipTween = Flip.from(state, {
        duration: DURATION,
        ease: EASE,
        scale: true,
        absolute: false,
      });
      tl.add(flipTween, 0);
    }

    // ── 2. Items-col: decoupled x (fast) + scaleX (normal) ───────────────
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

      gsap.set(itemsColEl, { transformOrigin: '100% 0%' });

      // Position: right edge moves to final position at scale speed
      if (Math.abs(dx) > 0.5) {
        tl.fromTo(itemsColEl,
          { x: dx },
          { x: 0, duration: DURATION, ease: EASE },
          0
        );
      }

      // Scale: grows from top-right corner toward bottom-left
      if (Math.abs(scaleFromX - 1) > 0.01 || Math.abs(scaleFromY - 1) > 0.01) {
        tl.fromTo(itemsColEl,
          { scaleX: scaleFromX, scaleY: scaleFromY },
          { scaleX: 1, scaleY: 1, duration: DURATION, ease: EASE },
          0
        );
      }
    }

    // ── 3. Background color ──────────────────────────────────────────────
    tl.to(container, {
      backgroundColor: BG[focusColumn],
      duration: DURATION,
      ease: EASE,
    }, 0);

    // ── 4. Opacity — fromTo() with explicit values ───────────────────────
    //
    //  Why fromTo() instead of from():
    //  from() reads the "current" value (which may be a leftover inline style
    //  from a previous animation) as the destination, causing wrong targets.
    //  fromTo() ignores any existing inline styles entirely — both FROM and TO
    //  are explicit, so animations are always predictable and glitch-free.
    //
    if (isItems) {
      // Non-active categories: full opacity → dimmed
      const dimmedCats = container.querySelectorAll('.category-item--dimmed');
      if (dimmedCats.length) {
        tl.fromTo(dimmedCats,
          { opacity: 1 },
          { opacity: 0.4, duration: DURATION, ease: EASE },
          0
        );
      }

      // Item rows: were dimmed (compact view) → now full opacity
      const itemRows = container.querySelectorAll('.item-row');
      if (itemRows.length) {
        tl.fromTo(itemRows,
          { opacity: 0.4 },
          { opacity: 1, duration: DURATION, ease: EASE },
          0
        );
      }
    } else {
      // Going back to categories: non-active categories undim
      const catItems = container.querySelectorAll('.category-item:not(.category-item--active)');
      if (catItems.length) {
        tl.fromTo(catItems,
          { opacity: wasItems ? 0.4 : 1 },
          { opacity: 1, duration: DURATION, ease: EASE },
          0
        );
      }

      // Item rows: now in compact view → dim them
      const itemRowsDimmed = container.querySelectorAll('.item-row--dimmed');
      if (itemRowsDimmed.length) {
        tl.fromTo(itemRowsDimmed,
          { opacity: 1 },
          { opacity: 0.4, duration: DURATION, ease: EASE },
          0
        );
      }
    }

    // ── 5. Poster: manual animation (same pattern as items-col) ─────────────
    //
    //  Why not FLIP for the poster:
    //  Flip.from() stores a reference to the OLD DOM node (the grid cell).
    //  After React re-renders, that node is unmounted. FLIP's data-flip-id
    //  cross-DOM matching is unreliable in practice, causing the poster to
    //  "jump" with no animation. Additionally, FLIP sets explicit width/height
    //  on elements even when scale:true is passed, which breaks the CSS Grid
    //  layout and causes neighbouring cells to shift vertically.
    //
    //  Solution: capture the grid-cell rect BEFORE the state change, then in
    //  useLayoutEffect query the NEW element directly and animate it with
    //  gsap.fromTo() using pure CSS transforms (x, y, scaleX, scaleY) —
    //  identical to the items-col approach.
    //
    //  Only the forward animation (categories → items) is captured; the
    //  reverse just snaps back, which avoids the overflow:hidden clip issue
    //  that would occur when trying to scale the grid cell outward.
    //
    const posterEl = container.querySelector<HTMLElement>('[data-flip-id="active-poster"]');
    if (posterEl && posterPrevRef.current) {
      const prev = posterPrevRef.current;
      posterPrevRef.current = null;

      const newRect = posterEl.getBoundingClientRect();
      const scaleFromX = prev.width  / newRect.width;
      const scaleFromY = prev.height / newRect.height;
      const dx = prev.left - newRect.left;
      const dy = prev.top  - newRect.top;

      gsap.set(posterEl, { transformOrigin: '0% 0%' });

      const posterTween = gsap.fromTo(posterEl,
        { x: dx, y: dy, scaleX: scaleFromX, scaleY: scaleFromY },
        { x: 0,  y: 0,  scaleX: 1,          scaleY: 1,
          duration: DURATION * 2, ease: 'power3.out' }
      );
      tl.add(posterTween, 0);
    }
  }, [focusColumn]);

  // ─── Capture state BEFORE state change, then switch ────────────────────────
  const captureAndSwitch = useCallback((newFocus: FocusColumn) => {
    if (!containerRef.current) return;

    const container = containerRef.current;

    // Categories-col: FLIP handles this (position unchanged, only size changes)
    const catCol = container.querySelector('[data-flip-id="categories-col"]');
    // Items-col: manual animation (position + size both change → FLIP can't
    // produce "grow from left" regardless of transformOrigin)
    const itemsColEl = container.querySelector<HTMLElement>('[data-flip-id="items-col"]');
    // Active poster: manual animation — same reason as items-col, plus FLIP's
    // cross-DOM matching (old grid-cell → new single-view element) is unreliable
    const posterEl = container.querySelector<HTMLElement>('[data-flip-id="active-poster"]');

    const catItems = container.querySelectorAll('.category-item');
    const itemRows = container.querySelectorAll('.item-row');

    // Kill running animations
    if (catCol) Flip.killFlipsOf(catCol);
    if (itemsColEl) gsap.killTweensOf(itemsColEl);
    if (posterEl) gsap.killTweensOf(posterEl);
    gsap.killTweensOf([...(catCol ? [catCol] : []), ...catItems, ...itemRows]);

    // Clear leftover inline styles so transitions start from a known state:
    //   - transforms on FLIP target: Flip.getState() must see the natural CSS
    //     layout (no scale transforms) to compute correct deltas
    //   - transforms on items-col: same reason, plus our manual animation
    //     reads getBoundingClientRect() which must reflect natural layout
    //   - opacity on items/categories: prevents stale values from being read
    //     as "natural" CSS values by the upcoming fromTo() calls
    if (catCol) gsap.set(catCol, { clearProps: 'transform' });
    if (itemsColEl) gsap.set(itemsColEl, { clearProps: 'transform' });
    if (posterEl) gsap.set(posterEl, { clearProps: 'transform' });
    gsap.set([...catItems, ...itemRows], { clearProps: 'opacity' });

    // Capture categories-col FLIP state from clean layout
    if (catCol) flipStateRef.current = Flip.getState(catCol);

    // Capture items-col rect from clean layout for manual animation
    if (itemsColEl) {
      const rect = itemsColEl.getBoundingClientRect();
      itemsColPrevRef.current = { left: rect.left, width: rect.width, height: rect.height };
    }

    // Capture poster rect only when entering items view (forward animation).
    // Reverse (items → categories) deliberately has no poster animation to
    // avoid overflow:hidden clipping when the grid cell tries to scale up.
    if (newFocus === 'items' && posterEl) {
      const rect = posterEl.getBoundingClientRect();
      posterPrevRef.current = { left: rect.left, top: rect.top, width: rect.width, height: rect.height };
    }

    setFocusColumn(newFocus);
  }, []);

  const activeCategory = menuData[activeCategoryIndex];
  const activeItems = activeCategory.items;

  // ─── Keyboard navigation ──────────────────────────────────────────────────
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowRight':
          if (focusColumn === 'categories') {
            captureAndSwitch('items');
            setActiveItemIndex(0);
          }
          break;
        case 'ArrowLeft':
          if (focusColumn === 'items') {
            captureAndSwitch('categories');
          }
          break;
        case 'ArrowDown':
          if (focusColumn === 'categories') {
            setActiveCategoryIndex((p) => Math.min(p + 1, menuData.length - 1));
            setActiveItemIndex(0);
          } else {
            setActiveItemIndex((p) => Math.min(p + 1, activeItems.length - 1));
          }
          break;
        case 'ArrowUp':
          if (focusColumn === 'categories') {
            setActiveCategoryIndex((p) => Math.max(p - 1, 0));
            setActiveItemIndex(0);
          } else {
            setActiveItemIndex((p) => Math.max(p - 1, 0));
          }
          break;
      }
    },
    [focusColumn, activeItems.length, captureAndSwitch]
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  const isCategoriesFocused = focusColumn === 'categories';
  const isItemsFocused = focusColumn === 'items';

  return (
    <div className="kiosk" ref={containerRef}>

      {/* ── Menu: categories + items ── */}
      <div className="kiosk-menu">

        {/* Categories column — FLIP scales this as a WHOLE BLOCK */}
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

      {/* ── Images ── */}
      <div
        className={`kiosk-images ${isItemsFocused ? 'kiosk-images--single' : 'kiosk-images--grid'}`}
      >
        {isItemsFocused ? (
          <div className="image-single-wrap">
            <div
              className="image-placeholder"
              data-flip-id="active-poster"
              style={{ backgroundColor: getItemColor(activeItemIndex) }}
            >
              <span className="image-label">{activeItems[activeItemIndex]?.name}</span>
            </div>
            <div className="image-details">
              <span>SUGAR ++</span>
              <span>SIZE M</span>
            </div>
          </div>
        ) : (
          <div className="image-grid">
            {[...Array(6)].map((_, i) => {
              const item = activeItems[i];
              return (
                <div key={i} className="image-cell">
                  <div
                    className="image-placeholder"
                    data-flip-id={i === activeItemIndex ? 'active-poster' : undefined}
                    style={{ backgroundColor: item ? getItemColor(i) : '#222' }}
                  >
                    {item && <span className="image-label">{item.name}</span>}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── Order ── */}
      <div className="kiosk-order">
        <OrderPanel items={orderItems} />
      </div>

      <Ticker />
    </div>
  );
}
