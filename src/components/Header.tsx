import { FolderOpenIcon, SaveIcon, SettingsIcon } from './Icons';

interface HeaderProps {
  progress: number;
  onSettingsClick: () => void;
  onExportClick: () => void;
  onImportClick: () => void;
}

// Each button's name is its label text; on narrow screens the label is visually hidden and only the icon shows.
function Header({ progress, onSettingsClick, onExportClick, onImportClick }: HeaderProps) {
  return (
    <header className="header">
      <div>
        <h1>LinguaFusion</h1>
        <div className="progress-bar" style={{ width: '200px' }}>
          <div className="progress-fill" style={{ width: `${progress}%` }} />
        </div>
        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
          {progress}% entdeckt
        </span>
      </div>

      <div className="header-actions">
        <button type="button" className="icon-btn" onClick={onExportClick}>
          <SaveIcon />
          <span className="icon-btn-label">Exportieren</span>
        </button>
        <button type="button" className="icon-btn" onClick={onImportClick}>
          <FolderOpenIcon />
          <span className="icon-btn-label">Importieren</span>
        </button>
        <button type="button" className="icon-btn" onClick={onSettingsClick}>
          <SettingsIcon />
          <span className="icon-btn-label">Einstellungen</span>
        </button>
      </div>
    </header>
  );
}

export default Header;
