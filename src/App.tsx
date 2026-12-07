import React, { useState } from 'react';
import { LevelUpWizard } from './components/LevelUpWizard';
import { createBlankCharacter } from './engine/rules';
import { CharacterSheetPage } from './pages/CharacterSheetPage';
import { CreationChoicePage } from './pages/CreationChoicePage';
import { CreationWizardPage } from './pages/CreationWizardPage';
import { ForgePage } from './pages/ForgePage';
import { HomePage } from './pages/HomePage';
import { AppStoreProvider, useAppStore } from './store/useAppStore';

type AppView =
  | { name: 'home' }
  | { name: 'create-choice' }
  | { name: 'create-wizard' }
  | { name: 'forge'; returnTo: AppView }
  | { name: 'sheet'; characterId: string; mode: 'play' | 'edit' };

const AppRouter: React.FC = () => {
  const { characters, addCharacter, updateCharacter } = useAppStore();
  const [view, setView] = useState<AppView>({ name: 'home' });
  const [levelUpCharId, setLevelUpCharId] = useState<string | null>(null);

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

  const levelUpChar = levelUpCharId
    ? characters.find((c) => c.id === levelUpCharId) ?? null
    : null;

  return (
    <>
      {view.name === 'home' && (
        <HomePage
          onCreateNew={() => setView({ name: 'create-choice' })}
          onOpenForge={() => setView({ name: 'forge', returnTo: { name: 'home' } })}
          onOpenCharacter={(id, mode) => setView({ name: 'sheet', characterId: id, mode })}
          onLevelUpCharacter={(id) => setLevelUpCharId(id)}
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
