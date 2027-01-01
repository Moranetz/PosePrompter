import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Lock, Unlock, Dice5, Undo2, Redo2, Heart, Trash2, X } from 'lucide-react';
import WoodFigure from './WoodFigure';
import { readPose } from './pose';
import { categoryDisplayNames, categoryGroupDefinitions } from '../data/categoryRegistry';
import { positionInFullList } from '../utils/optionPosition';
import './studio.css';

// Short names for the groups in categoryRegistry, in the order they're shown.
const GROUPS = [['BodyPose', 'Pose'], ['FacialExpression', 'Face'], ['Outfit', 'Clothes'], ['Aesthetic', 'Style'], ['Framing', 'Camera'], ['Background', 'Place']];
// With no single newest choice, the body pose decides the legs, so a shuffle never stands a reclining figure up.
const LIMB_ORDER = ['Legs', 'Arms', 'Hands', 'BodyPose'];

const titleOf = (option) => (typeof option === 'string' ? option : option?.title || option?.prompt || '');
const nameOf = (key) => categoryDisplayNames[key] || key;

// The menus in the order they were last changed, so the figure shows the newest choice.
export function useRecent(selections) {
  const seen = useRef({ selections, order: LIMB_ORDER });
  if (seen.current.selections !== selections) {
    const before = seen.current.selections;
    const changed = Object.keys(selections).filter((k) => selections[k] !== before[k]);
    // A shuffle or a preset changes many at once, and then no single one is newest.
    const order = changed.length > 2 ? LIMB_ORDER : [...seen.current.order.filter((k) => !changed.includes(k)), ...changed];
    seen.current = { selections, order };
  }
  return seen.current.order;
}

function OptionList({ menu, options, all, chosen, favorites, signedIn, onPick, onFavorite, onRemove, onAdd, onClose }) {
  const box = useRef(null);
  const [search, setSearch] = useState('');
  useEffect(() => { box.current?.showModal?.(); box.current?.querySelector('[aria-current="true"]')?.scrollIntoView({ block: 'center' }); }, []);
  // Signing in opens its own window, which would sit behind this one.
  const withAccount = (act) => { if (!signedIn) box.current.close(); act(); };
  const words = search.trim().toLowerCase();
  const rows = options.map((option, shown) => ({ option, shown, at: positionInFullList(all, options, shown) }))
    .filter(({ option }) => !words || `${titleOf(option)} ${option?.prompt || ''}`.toLowerCase().includes(words));
  return (
    <dialog ref={box} className="pp-list" aria-label={nameOf(menu)} onClose={onClose} onClick={(e) => { if (e.target === box.current) box.current.close(); }}>
      <header>
        <h2>{nameOf(menu)}</h2>
        <button className="pp-icon" aria-label="Close" onClick={() => box.current.close()}><X size={22} /></button>
        {options.length > 12 && <input type="search" aria-label={`Search ${nameOf(menu)}`} placeholder={`Search ${options.length} options`} value={search} onChange={(e) => setSearch(e.target.value)} />}
      </header>
      <ul>
        {rows.map(({ option, shown, at }) => {
          const id = option?.id || at, liked = favorites.includes(id);
          return (
            <li key={id}>
              <button className="pp-option" aria-current={at === chosen} onClick={() => { onPick(at); box.current.close(); }}>{titleOf(option)}</button>
              <button className="pp-icon" aria-pressed={liked} aria-label={`${liked ? 'Remove from' : 'Add to'} favorites: ${titleOf(option)}`} onClick={() => withAccount(() => onFavorite(id))}><Heart size={18} fill={liked ? 'currentColor' : 'none'} /></button>
              <button className="pp-icon" aria-label={`Hide: ${titleOf(option)}`} onClick={(e) => { const button = e.currentTarget; withAccount(() => onRemove(option, shown, button)); }}><Trash2 size={18} /></button>
            </li>
          );
        })}
        {rows.length === 0 && <li className="pp-none">Nothing matches.</li>}
      </ul>
      <footer><button className="pp-button" onClick={() => { box.current.close(); onAdd(); }}>Write your own</button></footer>
    </dialog>
  );
}

export default function Studio({
  groups, options, optionsFor, selections, locked, included, autoExcluded, favorites,
  active, onActive, onSelect, onStep, onClear, signedIn, onChooseMenus, onClearAll, onShuffle, onLock, onInclude,
  onFavorite, onRemove, onAdd, undo, redo, canUndo, canRedo,
  preset, onPreset, prompt, onCopy, copied, more,
}) {
  const [listOpen, setListOpen] = useState(false);
  const recent = useRecent(selections);

  const pick = (key) => (selections[key] === undefined ? undefined : options[key]?.[selections[key]]);
  const pose = useMemo(() => readPose(pick, recent), [selections, options, recent]);   // eslint-disable-line react-hooks/exhaustive-deps

  const tabs = useMemo(() => GROUPS.map(([key, label]) => {
    const def = categoryGroupDefinitions.find((d) => d.allCategories.includes(key));
    const group = groups.find((g) => g.title === def.title);
    return group && { label, title: def.title, all: def.allCategories, menus: group.categories };
  }).filter((t) => t && t.menus.length), [groups]);
  const tab = tabs.find((t) => t.all.includes(active)) || tabs[0];
  const menu = active && tab?.all.includes(active) ? active : tab?.menus[0];
  // A part of the figure can open a menu that's switched off in the settings. Show it while it's in use.
  const menus = tab ? (tab.menus.includes(menu) ? tab.menus : [...tab.menus, menu]) : [];

  if (!tab) return <main className="pp-studio"><p className="pp-empty">Every menu is hidden. Turn some back on under Menus.</p>{more}</main>;

  const shown = optionsFor(menu);
  const current = pick(menu);
  const place = current ? shown.indexOf(current) : -1;
  const step = (by) => onStep(menu, by);
  const skipped = autoExcluded.includes(menu);
  const words = prompt ? prompt.split(/\s+/).length : 0;

  return (
    <main className="pp-studio">
      <section className="pp-stage" aria-label="The figure">
        <WoodFigure pose={pose} onPart={onActive} label={`A wooden figure. ${pick('BodyPose') ? titleOf(pick('BodyPose')) : 'Standing'}.`} />
        <div className="pp-plate">
          <button className="pp-step" aria-label={`Previous ${nameOf(menu)}`} onClick={() => step(-1)}><ChevronLeft size={28} strokeWidth={3} /></button>
          <button className="pp-name" aria-haspopup="dialog" onClick={() => setListOpen(true)}>
            <small>{nameOf(menu)}{place >= 0 ? `, ${place + 1} of ${shown.length}` : `, ${shown.length} choices`}</small>
            <b aria-live="polite">{current ? titleOf(current) : 'Nothing picked'}</b>
          </button>
          <button className="pp-step" aria-label={`Next ${nameOf(menu)}`} onClick={() => step(1)}><ChevronRight size={28} strokeWidth={3} /></button>
        </div>
      </section>

      <section className="pp-panel" aria-label="Choices">
        <div className="pp-row">
          <button className="pp-button pp-main" onClick={onShuffle}><Dice5 size={20} /> Shuffle</button>
          <button className="pp-icon" aria-label="Undo" disabled={!canUndo} onClick={undo}><Undo2 size={22} /></button>
          <button className="pp-icon" aria-label="Redo" disabled={!canRedo} onClick={redo}><Redo2 size={22} /></button>
        </div>

        <nav className="pp-tabs" aria-label="Groups">
          {tabs.map((t) => <button key={t.label} aria-current={t === tab} onClick={() => onActive(t.menus[0])}>{t.label}</button>)}
        </nav>
        <div className="pp-menus">
          {menus.map((key) => (
            <button key={key} aria-current={key === menu} className={pick(key) ? 'pp-set' : ''} onClick={() => onActive(key)}>
              {locked[key] && <Lock size={15} aria-label="Locked" />}{nameOf(key)}
            </button>
          ))}
          {tab.all.length > 1 && <button className="pp-choose" onClick={() => onChooseMenus(tab.title)}>Choose menus</button>}
        </div>

        <div className="pp-tools">
          <button aria-pressed={!!locked[menu]} onClick={() => onLock(menu)}>{locked[menu] ? <Lock size={17} /> : <Unlock size={17} />}{locked[menu] ? 'Locked' : 'Lock it'}</button>
          <button aria-pressed={included[menu] === false} onClick={() => onInclude(menu)}>{included[menu] === false ? 'Left out' : 'Leave out'}</button>
          <button disabled={!current} onClick={() => onClear(menu)}>Clear it</button>
        </div>
        {skipped && <p className="pp-note">The style you picked already covers this, so it stays out of the prompt.</p>}

        <div className="pp-slip">
          <h2>Your prompt{words > 0 && <small>{words} {words === 1 ? 'word' : 'words'}</small>}</h2>
          <p>{prompt || 'Pick something and it shows up here in words.'}</p>
        </div>
        <div className="pp-row">
          <button className="pp-button" disabled={!prompt} onClick={onCopy}>{copied ? 'Copied' : 'Copy it'}</button>
          <button className="pp-button pp-quiet" disabled={!prompt} onClick={() => { window.location.hash = '#ai-image-generator'; }}>Make a picture</button>
        </div>

        <div className="pp-look">
          <button className="pp-icon" aria-label="Previous look" onClick={() => onPreset(-1)}><ChevronLeft size={22} /></button>
          <span><small>{preset ? `Look ${preset.number} of ${preset.count}` : 'Ready-made looks'}</small><b>{preset ? preset.title : 'Try one'}</b></span>
          <button className="pp-icon" aria-label="Next look" onClick={() => onPreset(1)}><ChevronRight size={22} /></button>
        </div>

        <details className="pp-more">
          <summary>Saved things and settings</summary>
          <div>{more}<button onClick={onClearAll}>Clear everything</button></div>
        </details>
      </section>

      {listOpen && (
        <OptionList
          menu={menu} options={shown} all={options[menu]} chosen={selections[menu]} favorites={favorites[menu] || []} signedIn={signedIn}
          onPick={(at) => onSelect(menu, at)} onFavorite={(id) => onFavorite(menu, id)}
          onRemove={(option, at, button) => onRemove(menu, option, at, button)} onAdd={() => onAdd(menu)} onClose={() => setListOpen(false)}
        />
      )}
    </main>
  );
}
