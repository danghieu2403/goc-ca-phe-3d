import { useEffect } from 'react';
import { ExternalMusicPlayer } from './audio/ExternalMusicPlayer';
import { lofiAmbienceEngine } from './audio/lofiAmbienceEngine';
import { spatialVoiceManager } from './audio/spatialVoiceManager';
import { getSocket } from './network/socketClient';
import { CafeScene } from './scene/CafeScene';
import { useCafeStore } from './store/useCafeStore';
import { HudOverlay } from './ui/HudOverlay';
import { LobbyModal } from './ui/LobbyModal';

export function App() {
  const joined = useCafeStore((s) => s.joined);
  const weather = useCafeStore((s) => s.weather);
  const music = useCafeStore((s) => s.music);
  const serverTimeOffsetMs = useCafeStore((s) => s.serverTimeOffsetMs);
  const volumes = useCafeStore((s) => s.volumes);

  // Establish socket connection on mount
  useEffect(() => {
    getSocket();
    spatialVoiceManager.init();
    return () => {
      spatialVoiceManager.stopAll();
    };
  }, []);

  // Sync Lofi & Rain audio engine with room environment state
  useEffect(() => {
    if (!joined) return;
    lofiAmbienceEngine.updateState(music, weather, serverTimeOffsetMs);
  }, [joined, music, weather, serverTimeOffsetMs]);

  // Sync mixer volume sliders
  useEffect(() => {
    lofiAmbienceEngine.setVolumes(volumes.music, volumes.rain);
    spatialVoiceManager.setMasterVoiceVolume(volumes.voice);
  }, [volumes.music, volumes.rain, volumes.voice]);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#1b1410]">
      <CafeScene />
      <LobbyModal />
      <ExternalMusicPlayer />
      <HudOverlay />
    </main>
  );
}

export default App;
