import './styles/main.css';
import { registerSW } from 'virtual:pwa-register';
import { audio } from './game/audio';
import { activateSkill, performBasicAttack, updateWorldSimulation } from './game/combat';
import { InputController } from './game/input';
import { PixelRenderer } from './game/renderer';
import { clearSaveData, formatPlayTime, hasSaveData, loadSaveData } from './game/save';
import { GameState } from './game/state';
import { GameUI } from './game/ui';

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let deferredInstallPrompt: BeforeInstallPromptEvent | null = null;

function bootstrap(): void {
  const canvas = document.getElementById('gameCanvas') as HTMLCanvasElement | null;
  const minimapCanvas = document.getElementById('minimapCanvas') as HTMLCanvasElement | null;
  const titleScreen = document.getElementById('titleScreen');
  const gameHud = document.getElementById('gameHud');

  if (!canvas) {
    throw new Error('Canvas #gameCanvas tidak ditemukan');
  }

  let ui!: GameUI;
  const state = new GameState(
    (msg, borderColor) => ui?.showToast(msg, borderColor),
    () => ui?.updateHUD()
  );

  const showTitleScreen = (): void => {
    input.reset();
    const toastArea = document.getElementById('toastArea');
    if (toastArea) toastArea.innerHTML = '';
    titleScreen?.classList.remove('hidden');
    gameHud?.classList.add('hidden');
    refreshTitleScreen();
  };

  const enterGameView = (): void => {
    titleScreen?.classList.add('hidden');
    gameHud?.classList.remove('hidden');
    renderer.resize();
    ui.updateHUD();
  };

  ui = new GameUI(state, showTitleScreen);
  const renderer = new PixelRenderer(canvas, minimapCanvas);

  window.addEventListener('resize', () => renderer.resize());

  const input = new InputController(
    document.getElementById('dpadContainer'),
    document.getElementById('dpadKnob'),
    {
      onAnyInteraction: () => audio.unlock(),
      onAttack: () => {
        if (!state.running || state.paused || ui.isAnyModalOpen()) return;
        performBasicAttack(state);
      },
      onInteract: () => {
        if (!state.running || state.paused || ui.isAnyModalOpen()) return;
        ui.handleInteraction();
      },
      onSkill: (num) => {
        if (!state.running || state.paused || ui.isAnyModalOpen()) return;
        activateSkill(state, num);
      },
      onQuickPotion: () => {
        if (!state.running || state.paused || ui.isAnyModalOpen()) return;
        if (!state.consumeItemFromBag('potion_hp')) {
          const hasAny = state.player.bag.some((i) => i.itemId === 'potion_hp');
          if (!hasAny) {
            ui.showToast('🧪 Ramuan Darah habis! Beli di Toko Perlengkapan.', 'border-rose-400');
          }
        }
      },
      onToggleInventory: () => {
        if (!state.running) return;
        if (ui.isAnyModalOpen()) ui.closeModals();
        else ui.openInventory();
      },
      onToggleQuests: () => {
        if (!state.running) return;
        if (ui.isAnyModalOpen()) ui.closeModals();
        else ui.openQuestBoard();
      },
      onEscape: () => {
        if (!state.running) {
          ui.closeModals();
          return;
        }
        if (ui.isAnyModalOpen()) {
          ui.closeModals();
        } else {
          ui.openModal('pauseModal');
        }
      }
    }
  );

  // Title Screen helpers
  const refreshTitleScreen = (): void => {
    const saveCard = document.getElementById('titleSaveCard');
    const saveSummary = document.getElementById('titleSaveSummary');
    const saveTime = document.getElementById('titleSaveTime');
    const btnContinue = document.getElementById('btnContinueGame');
    const btnReset = document.getElementById('btnTitleResetSave');
    const btnHelp = document.getElementById('btnTitleHelp');

    const saved = loadSaveData();
    if (saved) {
      saveCard?.classList.remove('hidden');
      btnContinue?.classList.remove('hidden');
      btnReset?.classList.remove('hidden');
      btnHelp?.classList.remove('col-span-2');
      if (saveSummary) {
        saveSummary.textContent = `LV.${saved.player.level} • 🪙 ${saved.player.gold}G • ⚔️ ${saved.player.totalKills} Kill • ⏱️ ${formatPlayTime(saved.player.playTimeSeconds)}`;
      }
      if (saveTime) {
        saveTime.textContent = new Date(saved.savedAt).toLocaleString('id-ID', {
          day: '2-digit',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit'
        });
      }
    } else {
      saveCard?.classList.add('hidden');
      btnContinue?.classList.add('hidden');
      btnReset?.classList.add('hidden');
      btnHelp?.classList.add('col-span-2');
    }
  };

  // Wire Title Screen buttons
  document.getElementById('btnContinueGame')?.addEventListener('click', () => {
    audio.unlock();
    audio.playTone(520, 'square', 0.1, 0.06, 720);
    if (state.loadSavedGame()) {
      enterGameView();
      ui.showToast('💾 Petualangan dilanjutkan! Selamat datang kembali di Eldoria!', 'border-emerald-400');
    }
  });

  document.getElementById('btnNewGame')?.addEventListener('click', () => {
    audio.unlock();
    if (hasSaveData()) {
      const ok = window.confirm('Memulai game baru akan menimpa data tersimpan sebelumnya. Lanjutkan?');
      if (!ok) return;
    }
    audio.playTone(440, 'square', 0.12, 0.07, 660);
    state.startNewGame();
    enterGameView();
    ui.showToast('⚔️ Selamat datang di Kota Eldoria! Buka menu MISI (📜) untuk memulai!', 'border-amber-400');
  });

  document.getElementById('btnTitleHelp')?.addEventListener('click', () => {
    ui.openModal('helpModal');
  });

  document.getElementById('btnTitleResetSave')?.addEventListener('click', () => {
    const ok = window.confirm('Hapus permanen data tersimpan di perangkat ini?');
    if (!ok) return;
    clearSaveData();
    refreshTitleScreen();
    ui.showToast('🗑️ Data tersimpan berhasil dihapus.', 'border-rose-400');
  });

  // Wire HUD & Touch buttons
  document.getElementById('btnOpenInventory')?.addEventListener('click', () => ui.openInventory());
  document.getElementById('btnOpenQuests')?.addEventListener('click', () => ui.openQuestBoard());
  document.getElementById('hudQuestTracker')?.addEventListener('click', () => ui.openQuestBoard());
  document.getElementById('btnOpenPause')?.addEventListener('click', () => ui.openModal('pauseModal'));
  document.getElementById('btnInteract')?.addEventListener('click', () => {
    audio.unlock();
    ui.handleInteraction();
  });

  const btnAttack = document.getElementById('btnBasicAttack');
  btnAttack?.addEventListener('mousedown', () => {
    audio.unlock();
    if (state.running && !state.paused && !ui.isAnyModalOpen()) performBasicAttack(state);
  });
  btnAttack?.addEventListener(
    'touchstart',
    (e) => {
      e.preventDefault();
      audio.unlock();
      if (state.running && !state.paused && !ui.isAnyModalOpen()) performBasicAttack(state);
    },
    { passive: false }
  );

  ([1, 2, 3] as const).forEach((s) => {
    document.getElementById(`btnSkill${s}`)?.addEventListener('click', () => {
      audio.unlock();
      if (state.running && !state.paused && !ui.isAnyModalOpen()) activateSkill(state, s);
    });
  });

  document.getElementById('btnQuickPotion')?.addEventListener('click', () => {
    audio.unlock();
    if (!state.running || state.paused || ui.isAnyModalOpen()) return;
    if (!state.consumeItemFromBag('potion_hp')) {
      const hasAny = state.player.bag.some((i) => i.itemId === 'potion_hp');
      if (!hasAny) {
        ui.showToast('🧪 Ramuan Darah habis! Beli di Toko Perlengkapan.', 'border-rose-400');
      }
    }
  });

  // Wire Modal Buttons
  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => ui.closeModals());
  });

  document.getElementById('btnSellAllLoot')?.addEventListener('click', () => ui.sellAllMaterials());
  document.getElementById('btnRestInn')?.addEventListener('click', () => ui.restAtInn());

  document.getElementById('btnManualSave')?.addEventListener('click', () => {
    state.saveGame(false);
    ui.refreshPauseModal();
  });

  document.getElementById('btnPauseSfx')?.addEventListener('click', () => {
    state.settings.sfxEnabled = !state.settings.sfxEnabled;
    audio.setSfxEnabled(state.settings.sfxEnabled);
    state.saveGame(true);
    ui.refreshPauseModal();
  });

  document.getElementById('btnPauseBgm')?.addEventListener('click', () => {
    audio.unlock();
    state.settings.bgmEnabled = !state.settings.bgmEnabled;
    audio.setBgmEnabled(state.settings.bgmEnabled);
    state.saveGame(true);
    ui.refreshPauseModal();
  });

  document.getElementById('btnPauseMinimap')?.addEventListener('click', () => {
    state.settings.showMinimap = !state.settings.showMinimap;
    state.saveGame(true);
    ui.refreshPauseModal();
    ui.updateHUD();
  });

  document.getElementById('btnPauseHelp')?.addEventListener('click', () => {
    ui.openModal('helpModal');
  });

  document.getElementById('btnBackToTitle')?.addEventListener('click', () => {
    ui.returnToTitle();
  });

  // PWA Install Prompt
  const btnInstallPwa = document.getElementById('btnInstallPwa');
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e as BeforeInstallPromptEvent;
    btnInstallPwa?.classList.remove('hidden');
  });

  btnInstallPwa?.addEventListener('click', async () => {
    if (!deferredInstallPrompt) return;
    await deferredInstallPrompt.prompt();
    const { outcome } = await deferredInstallPrompt.userChoice;
    if (outcome === 'accepted') {
      ui.showToast('📲 Aplikasi berhasil di-install!', 'border-sky-400');
      btnInstallPwa.classList.add('hidden');
    }
    deferredInstallPrompt = null;
  });

  // Save on tab hide/close
  window.addEventListener('pagehide', () => {
    if (state.running) state.saveGame(true);
  });

  // Register Service Worker for Offline PWA
  registerSW({
    immediate: true,
    onOfflineReady() {
      ui.showToast('⚡ Siap dimainkan secara offline!', 'border-sky-400');
    }
  });

  // Initial state: render Eldoria Town subtly behind title screen
  state.populateMonsters();
  state.spawnBoss();
  refreshTitleScreen();

  // Main 60fps Game Loop
  let lastTime = 0;
  let hudSyncAccum = 0;
  function gameLoop(timestamp: number): void {
    if (!lastTime) lastTime = timestamp;
    const dt = Math.min(0.05, (timestamp - lastTime) / 1000);
    lastTime = timestamp;

    if (state.running && !state.paused) {
      const allowControl = !ui.isAnyModalOpen();
      updateWorldSimulation(state, dt, input.getMoveVector(), allowControl);
      hudSyncAccum += dt;
      if (hudSyncAccum >= 0.08) {
        hudSyncAccum = 0;
        ui.updateHUD();
      }
    }

    renderer.draw(state, timestamp);
    requestAnimationFrame(gameLoop);
  }

  requestAnimationFrame(gameLoop);
}

bootstrap();
