import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ImportCharacterModal } from './components/ImportCharacterModal';
import { ImportCompendiumModal } from './components/ImportCompendiumModal';
import { LevelUpWizard } from './components/LevelUpWizard';
import { PrintableSheet } from './components/PrintableSheet';
import { ShareCharacterModal } from './components/ShareCharacterModal';
import {
  fetchCompendiumFromUrl,
  parseCompendiumHash,
  type CompendiumCounts,
} from './engine/compendiumDb';
import { computeCharacterStats, createBlankCharacter, generateId } from './engine/rules';
import { clearImportHash, parseImportHash } from './engine/share';
import { CharacterSheetPage } from './pages/CharacterSheetPage';
import { CreationChoicePage } from './pages/CreationChoicePage';
import { CreationWizardPage } from './pages/CreationWizardPage';
import { ForgePage } from './pages/ForgePage';
import { HomePage } from './pages/HomePage';
import { AppStoreProvider, useAppStore } from './store/useAppStore';
import type { Character, CompendiumPack } from './types/dnd';
import { useWakeLockManager } from './utils/wakeLock';

type AppView =
  | { name: 'home' }
  | { name: 'create-choice' }
  | { name: 'create-wizard' }
  | { name: 'forge'; returnTo: AppView }
  | { name: 'sheet'; characterId: string; mode: 'play' | 'edit' };

const AppRouter: React.FC = () => {
  useWakeLockManager();
  const {
    characters,
    compendiumPacks,
    allClasses,
    allSubclasses,
    allSpecies,
    allFeats,
    allSpells,
    addCharacter,
    updateCharacter,
    replaceCharacter,
    importCompendiumPack,
  } = useAppStore();

  const [view, setView] = useState<AppView>({ name: 'home' });
  const [levelUpCharId, setLevelUpCharId] = useState<string | null>(null);
  const [shareCharId, setShareCharId] = useState<string | null>(null);
  const [printOverrideCharId, setPrintOverrideCharId] = useState<string | null>(null);

  // Estado para recepción de enlace #import=
  const [pendingImportChar, setPendingImportChar] = useState<Character | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  // Estado para recepción de enlace mágico #compendium=
  const [compendiumLoading, setCompendiumLoading] = useState(false);
  const [compendiumLoadingUrl, setCompendiumLoadingUrl] = useState<string | null>(null);
  const [pendingCompendium, setPendingCompendium] = useState<{
    pack: CompendiumPack;
    counts: CompendiumCounts;
  } | null>(null);
  const [compendiumImportError, setCompendiumImportError] = useState<string | null>(null);
  const [compendiumSaving, setCompendiumSaving] = useState(false);
  const compendiumRequestIdRef = useRef(0);

  const inspectLocationHash = useCallback(() => {
    const hash = window.location.hash;

    const charResult = parseImportHash(hash);
    if (charResult) {
      if (charResult.ok) {
        setImportError(null);
        setPendingImportChar(charResult.character);
      } else {
        setPendingImportChar(null);
        setImportError(charResult.error);
      }
      return;
    }

    const compResult = parseCompendiumHash(hash);
    if (!compResult) return;

    const requestId = ++compendiumRequestIdRef.current;
    if (!compResult.ok) {
      setCompendiumLoading(false);
      setCompendiumLoadingUrl(null);
      setPendingCompendium(null);
      setCompendiumImportError(compResult.error);
      return;
    }

    setCompendiumImportError(null);
    setPendingCompendium(null);
    setCompendiumLoading(true);
    setCompendiumLoadingUrl(compResult.url);

    void fetchCompendiumFromUrl(compResult.url).then((res) => {
      if (compendiumRequestIdRef.current !== requestId) return;
      setCompendiumLoading(false);
      setCompendiumLoadingUrl(null);
      if (res.ok) {
        setPendingCompendium({ pack: res.pack, counts: res.counts });
      } else {
        setCompendiumImportError(res.error);
      }
    });
  }, []);

  useEffect(() => {
    inspectLocationHash();
    window.addEventListener('hashchange', inspectLocationHash);
    return () => window.removeEventListener('hashchange', inspectLocationHash);
  }, [inspectLocationHash]);

  // Disparar window.print() tras montar PrintableSheet desde pantalla principal
  useEffect(() => {
    if (!printOverrideCharId) return;

    const handleAfterPrint = () => {
      setPrintOverrideCharId(null);
    };

    window.addEventListener('afterprint', handleAfterPrint);
    const timer = window.setTimeout(() => {
      window.print();
    }, 80);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('afterprint', handleAfterPrint);
    };
  }, [printOverrideCharId]);

  const handleStartFreeEdit = () => {
    const blank = createBlankCharacter({
      name: 'Nuevo Aventurero',
      speciesId: 'humano',
      speciesName: 'Humano',
      classId: 'guerrero',
      className: 'Guerrero',
      backgroundId: 'soldado',
      backgroundName: 'Soldado',
    });
    const res = addCharacter(blank);
    if (res.ok) {
      setView({ name: 'sheet', characterId: blank.id, mode: 'edit' });
    }
  };

  const handleConfirmUrlImport = (incoming: Character) => {
    const idConflict = characters.some((c) => c.id === incoming.id);
    const prepared: Character = {
      ...incoming,
      id: idConflict ? generateId('pj') : incoming.id,
      updatedAt: new Date().toISOString(),
    };
    const res = addCharacter(prepared);
    clearImportHash();
    setPendingImportChar(null);
    setImportError(null);
    if (res.ok) {
      setView({ name: 'sheet', characterId: prepared.id, mode: 'play' });
    }
  };

  const handleReplaceUrlImport = (targetId: string, incoming: Character) => {
    const saved = replaceCharacter(targetId, incoming);
    clearImportHash();
    setPendingImportChar(null);
    setImportError(null);
    setView({ name: 'sheet', characterId: saved.id, mode: 'play' });
  };

  const handleCancelUrlImport = () => {
    clearImportHash();
    setPendingImportChar(null);
    setImportError(null);
  };

  const handleConfirmCompendiumImport = async (pack: CompendiumPack) => {
    setCompendiumSaving(true);
    await importCompendiumPack(pack);
    setCompendiumSaving(false);
    compendiumRequestIdRef.current += 1;
    clearImportHash();
    setPendingCompendium(null);
    setCompendiumImportError(null);
    setCompendiumLoading(false);
    setCompendiumLoadingUrl(null);
  };

  const handleCancelCompendiumImport = () => {
    compendiumRequestIdRef.current += 1;
    clearImportHash();
    setPendingCompendium(null);
    setCompendiumImportError(null);
    setCompendiumLoading(false);
    setCompendiumLoadingUrl(null);
  };

  const existingCompendiumForPending = useMemo(
    () =>
      pendingCompendium
        ? compendiumPacks.find((p) => p.id === pendingCompendium.pack.id) ?? null
        : null,
    [pendingCompendium, compendiumPacks]
  );

  const levelUpChar = levelUpCharId
    ? characters.find((c) => c.id === levelUpCharId) ?? null
    : null;

  const shareChar = shareCharId
    ? characters.find((c) => c.id === shareCharId) ?? null
    : null;

  // Personaje activo para imprimir: prioridad al botón de la pantalla principal o a la ficha abierta
  const printableCharId =
    printOverrideCharId ?? (view.name === 'sheet' ? view.characterId : null);

  const printableChar = useMemo(
    () => (printableCharId ? characters.find((c) => c.id === printableCharId) ?? null : null),
    [printableCharId, characters]
  );

  const printableStats = useMemo(
    () =>
      printableChar
        ? computeCharacterStats(
            printableChar,
            allClasses,
            allSpecies,
            allFeats,
            allSubclasses,
            allSpells
          )
        : null,
    [printableChar, allClasses, allSpecies, allFeats, allSubclasses, allSpells]
  );

  return (
    <>
      <div className="print:hidden">
        {view.name === 'home' && (
          <HomePage
            onCreateNew={() => setView({ name: 'create-choice' })}
            onOpenForge={() => setView({ name: 'forge', returnTo: { name: 'home' } })}
            onOpenCharacter={(id, mode) => setView({ name: 'sheet', characterId: id, mode })}
            onLevelUpCharacter={(id) => setLevelUpCharId(id)}
            onShareCharacter={(id) => setShareCharId(id)}
            onPrintCharacter={(id) => setPrintOverrideCharId(id)}
          />
        )}

        {view.name === 'create-choice' && (
          <CreationChoicePage
            onBack={() => setView({ name: 'home' })}
            onSelectWizard={() => setView({ name: 'create-wizard' })}
            onSelectFreeEdit={handleStartFreeEdit}
          />
        )}

        {view.name === 'create-wizard' && (
          <CreationWizardPage
            onBack={() => setView({ name: 'create-choice' })}
            onComplete={(char) => {
              const res = addCharacter(char);
              if (res.ok) {
                setView({ name: 'sheet', characterId: char.id, mode: 'play' });
              } else {
                setView({ name: 'home' });
              }
            }}
          />
        )}

        {view.name === 'forge' && <ForgePage onBack={() => setView(view.returnTo)} />}

        {view.name === 'sheet' && (
          <CharacterSheetPage
            characterId={view.characterId}
            initialMode={view.mode}
            onBack={() => setView({ name: 'home' })}
            onOpenForge={() =>
              setView({
                name: 'forge',
                returnTo: { name: 'sheet', characterId: view.characterId, mode: 'edit' },
              })
            }
            onShare={(id) => setShareCharId(id)}
            onPrint={() => window.print()}
          />
        )}

        <LevelUpWizard
          character={levelUpChar}
          onClose={() => setLevelUpCharId(null)}
          onConfirm={(updated) => {
            updateCharacter(updated);
            setLevelUpCharId(null);
          }}
        />

        <ShareCharacterModal
          character={shareChar}
          onClose={() => setShareCharId(null)}
        />

        <ImportCharacterModal
          pendingCharacter={pendingImportChar}
          errorMessage={importError}
          existingCharacters={characters}
          onConfirmImport={handleConfirmUrlImport}
          onReplaceCharacter={handleReplaceUrlImport}
          onCancel={handleCancelUrlImport}
        />

        <ImportCompendiumModal
          loading={compendiumLoading}
          loadingUrl={compendiumLoadingUrl}
          pendingCompendium={pendingCompendium}
          errorMessage={compendiumImportError}
          existingPack={existingCompendiumForPending}
          saving={compendiumSaving}
          onConfirmImport={handleConfirmCompendiumImport}
          onCancel={handleCancelCompendiumImport}
        />
      </div>

      {/* Hoja A4 dedicada a impresión / exportación PDF nativa */}
      {printableChar && printableStats && (
        <PrintableSheet character={printableChar} stats={printableStats} />
      )}
    </>
  );
};

export const App: React.FC = () => {
  return (
    <AppStoreProvider>
      <AppRouter />
    </AppStoreProvider>
  );
};

export default App;
