import React from 'react';
import { DopamineDietProvider, useDopamineDiet } from './state/store';
import { NavigationShell } from './components/NavigationShell';
import { ScrollDestination } from './destinations/ScrollDestination';
import { ScreenTimeDestination } from './destinations/ScreenTimeDestination';
import { SettingsDestination } from './destinations/SettingsDestination';

const DopamineDietShellContent: React.FC = () => {
  const { destination } = useDopamineDiet();

  return (
    <NavigationShell>
      <div className={destination === 'scroll' ? 'block' : 'hidden'}>
        <ScrollDestination />
      </div>
      <div className={destination === 'screen-time' ? 'block' : 'hidden'}>
        <ScreenTimeDestination />
      </div>
      <div className={destination === 'settings' ? 'block' : 'hidden'}>
        <SettingsDestination />
      </div>
    </NavigationShell>
  );
};

export const App: React.FC = () => (
  <DopamineDietProvider>
    <DopamineDietShellContent />
  </DopamineDietProvider>
);

export default App;
