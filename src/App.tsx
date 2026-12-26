import { useEffect } from 'react';
import { GameProvider, useGame } from './store/GameContext';
import { initMusicAutoStart } from './game/music';
import TermsPopup from './components/TermsPopup';
import RegisterUsername from './components/RegisterUsername';
import MainMenu from './components/MainMenu';
import GameScreen from './components/GameScreen';
import Shops from './components/Shops';
import Profile from './components/Profile';
import { VenuesScreen, EventScreen, MinigameScreen, LeaderboardScreen, RewardsScreen } from './components/Modes';

function Shell() {
  const { player, screen, toast } = useGame();
  // musik latar mulai setelah klik/sentuh pertama pengguna
  useEffect(() => { initMusicAutoStart(); }, []);

  return (
    <div className="w-full h-full min-h-screen flex flex-col" style={{ background: '#04081f' }}>
      {!player.usernameRegistered ? <RegisterUsername /> : !player.acceptedTerms && <TermsPopup />}
      {screen === 'menu' && <MainMenu />}
      {screen === 'venues' && <VenuesScreen />}
      {screen === 'event' && <EventScreen />}
      {screen === 'minigame' && <MinigameScreen />}
      {screen === 'shop' && <Shops />}
      {screen === 'game' && <GameScreen key="game" />}
      {screen === 'leaderboard' && <LeaderboardScreen />}
      {screen === 'rewards' && <RewardsScreen />}
      {screen === 'profile' && <Profile />}

      {/* toast */}
      {toast && (
        <div className="fixed left-1/2 -translate-x-1/2 bottom-6 z-[60] px-4 py-2.5 rounded-xl font-bold text-sm border-2 border-yellow-400 shadow-2xl max-w-[90vw] text-center" style={{ background: 'linear-gradient(180deg,#1c2658,#080d2a)', boxShadow: '0 8px 30px rgba(0,0,0,.7), 0 0 20px rgba(245,197,24,.3)', animation: 'floaty 1s ease-in-out infinite' }}>
          {toast}
        </div>
      )}

    </div>
  );
}

export default function App() {
  return (
    <GameProvider>
      <Shell />
    </GameProvider>
  );
}
