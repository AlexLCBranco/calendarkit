// CK-134: Options → "Export notes" / "Import notes", on every page: the notes' only backup and the way to move them to
// another device. Export saves every note as a JSON file; Import merges such a file (per slot the file's text wins) and
// says how many games came in, or why nothing changed.

import { useContext, useEffect, useRef, useState } from 'react';
import { PRIVATE_SITE } from '../gate';
import { exportFile, localNotesStore, parseExport } from '../slate/notes';
import { PopoverOpen } from './Popover';

export function NotesBackup() {
  const notes = localNotesStore();
  const [message, setMessage] = useState<{ text: string; error?: boolean }>();
  const file = useRef<HTMLInputElement>(null);
  // Options opened again: the last time's message is gone
  const open = useContext(PopoverOpen);
  useEffect(() => {
    if (open) setMessage(undefined);
  }, [open]);
  const exportNotes = () => {
    notes.flush();
    const blob = new Blob([exportFile(notes.all())], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${PRIVATE_SITE ? 'calendarkit' : 'hoops-calendar'}-notes-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    const n = Object.keys(notes.all()).length;
    setMessage({ text: `Exported notes for ${n} game${n === 1 ? '' : 's'}.` });
  };
  const importNotes = async (f: File) => {
    try {
      const n = notes.importNotes(parseExport(await f.text()));
      setMessage({ text: `Imported notes for ${n} game${n === 1 ? '' : 's'}.` });
    } catch (e) {
      setMessage({ text: `Not imported: ${(e as Error).message}. Nothing was changed.`, error: true });
    }
  };
  return (
    <div className="ck-notes-backup" data-testid="notes-backup">
      <div className="ck-opt-row">
        <button type="button" className="ck-tool" title="Save every note as a file" onClick={exportNotes} data-testid="notes-export">
          Export notes
        </button>
        <button type="button" className="ck-tool" title="Add the notes of an exported file to the ones here" onClick={() => file.current?.click()} data-testid="notes-import">
          Import notes
        </button>
        <input
          ref={file}
          type="file"
          accept="application/json,.json"
          hidden
          data-testid="notes-file"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) void importNotes(f);
          }}
        />
      </div>
      <span className={`ck-notes-backup-msg${message?.error ? ' ck-error' : ''}`} role="status" data-testid="notes-message">
        {message?.text ?? ''}
      </span>
    </div>
  );
}
