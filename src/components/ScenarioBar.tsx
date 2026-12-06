// A simulator's saved scenarios, as one line: a chip per scenario (a click puts its picks on screen), "•" on the active
// one while the picks on screen differ from it, rename and delete on the active one, Save (over the active one) and
// "Save as…". The logic is src/data/scenarios.ts; the destination holds the list (useScenarios), so the active
// scenario lasts while another page is on show.

import { useCallback, useState } from 'react';
import { activate, edited, picksOf, readScenarios, remove, rename, saveAs, SCENARIOS_KEY, writeScenarios, NAME_MAX, type Codec, type Scenarios, type SimulatorId } from '../data/scenarios';
import './styles/scenarios.css';

/** A simulator's saved scenarios and their setter (which stores them). */
export interface ScenarioControl<P> {
  store: Scenarios<P>;
  onStore: (next: Scenarios<P>) => void;
}

const stored = () => {
  try {
    return localStorage.getItem(SCENARIOS_KEY);
  } catch {
    return null; // blocked site data: the scenarios then live for the page only
  }
};

/** One simulator's saved scenarios, read from the browser's storage once and written on every change. */
export function useScenarios<P>(id: SimulatorId, codec: Codec<P>): ScenarioControl<P> {
  const [store, setStore] = useState<Scenarios<P>>(() => readScenarios(stored(), id, codec));
  const onStore = useCallback(
    (next: Scenarios<P>) => {
      setStore(next);
      try {
        // the other simulator's list is read at the moment of writing, so neither overwrites the other
        const text = writeScenarios(stored(), id, next, codec);
        if (text === null) localStorage.removeItem(SCENARIOS_KEY);
        else localStorage.setItem(SCENARIOS_KEY, text);
      } catch {
        /* full or blocked: kept in memory */
      }
    },
    [id, codec],
  );
  return { store, onStore };
}

function NameBox({ initial, placeholder, onDone }: { initial: string; placeholder: string; onDone: (name?: string) => void }) {
  return (
    <input
      className="ck-scen-name"
      autoFocus
      defaultValue={initial}
      placeholder={placeholder}
      maxLength={NAME_MAX}
      aria-label="Scenario name"
      data-testid="scenario-name"
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === 'Enter') onDone(e.currentTarget.value);
        if (e.key === 'Escape') onDone(undefined);
      }}
      onBlur={() => onDone(undefined)}
    />
  );
}

export interface ScenarioBarProps<P> extends ScenarioControl<P> {
  codec: Codec<P>;
  /** The picks on screen. */
  picks: P;
  /** Puts a saved scenario's picks on screen. */
  onLoad: (picks: P) => void;
}

export function ScenarioBar<P>({ store, onStore, codec, picks, onLoad }: ScenarioBarProps<P>) {
  const [naming, setNaming] = useState<'new' | 'rename'>();
  const [confirm, setConfirm] = useState(false);
  const isEdited = edited(store, picks, codec);
  return (
    <div className="ck-scen" data-testid="scenarios" data-capture-exclude="true" data-active={store.active} data-edited={isEdited || undefined}>
      <span className="ck-scen-label">Scenarios</span>
      <span className="ck-scen-list">
        {!store.saved.length && !naming && <span className="ck-scen-none">none saved yet</span>}
        {store.saved.map((s) => {
          const active = s.name === store.active;
          if (active && naming === 'rename')
            return (
              <NameBox
                key={s.name}
                initial={s.name}
                placeholder="Name"
                onDone={(n) => {
                  setNaming(undefined);
                  if (n !== undefined) onStore(rename(store, s.name, n));
                }}
              />
            );
          return (
            <span key={s.name} className={`ck-scen-item${active ? ' ck-scen-active' : ''}`}>
              <button
                type="button"
                className="ck-scen-chip"
                data-testid="scenario"
                data-name={s.name}
                aria-pressed={active}
                title={active ? (isEdited ? 'Changed since saved: click to go back to the saved picks' : 'On screen') : 'Show these picks'}
                onClick={() => {
                  setConfirm(false);
                  onStore(activate(store, s.name));
                  onLoad(picksOf(store, s.name)!);
                }}
              >
                {s.name}
                {active && isEdited && (
                  <span className="ck-scen-edited" data-testid="scenario-edited" title="Changed since saved">
                    {' '}
                    •
                  </span>
                )}
              </button>
              {active && (
                <>
                  <button type="button" className="ck-scen-x" title="Rename" aria-label="Rename this scenario" data-testid="scenario-rename" onClick={() => (setConfirm(false), setNaming('rename'))}>
                    ✎
                  </button>
                  <button
                    type="button"
                    className={`ck-scen-x${confirm ? ' ck-scen-confirm' : ''}`}
                    title={confirm ? 'Click again to delete (the picks on screen stay)' : 'Delete this scenario'}
                    aria-label="Delete this scenario"
                    data-testid="scenario-delete"
                    onBlur={() => setConfirm(false)}
                    onClick={() => {
                      if (confirm) onStore(remove(store, s.name));
                      setConfirm(!confirm);
                    }}
                  >
                    {confirm ? 'Delete?' : '×'}
                  </button>
                </>
              )}
            </span>
          );
        })}
      </span>
      {store.active !== undefined && (
        <button type="button" className="ck-scen-btn" disabled={!isEdited} title={`Save the picks on screen as "${store.active}"`} data-testid="scenario-save" onClick={() => onStore(saveAs(store, store.active!, picks))}>
          Save
        </button>
      )}
      {naming === 'new' ? (
        <NameBox
          initial=""
          placeholder="Name, then Enter"
          onDone={(n) => {
            setNaming(undefined);
            if (n !== undefined) onStore(saveAs(store, n, picks));
          }}
        />
      ) : (
        <button type="button" className="ck-scen-btn" title="Save the picks on screen under a new name (a name already used is replaced)" data-testid="scenario-saveas" onClick={() => (setConfirm(false), setNaming('new'))}>
          Save as…
        </button>
      )}
    </div>
  );
}
