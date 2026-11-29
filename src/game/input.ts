export interface InputCallbacks {
  onAttack: () => void;
  onInteract: () => void;
  onSkill: (skillNum: 1 | 2 | 3) => void;
  onQuickPotion: () => void;
  onToggleInventory: () => void;
  onToggleQuests: () => void;
  onEscape: () => void;
  onAnyInteraction: () => void;
}

export class InputController {
  private keys: Record<string, boolean> = {};
  private joyActive = false;
  private joyVec = { x: 0, y: 0 };
  private dpadContainer: HTMLElement | null;
  private dpadKnob: HTMLElement | null;

  constructor(
    dpadContainer: HTMLElement | null,
    dpadKnob: HTMLElement | null,
    callbacks: InputCallbacks
  ) {
    this.dpadContainer = dpadContainer;
    this.dpadKnob = dpadKnob;
    this.bindKeyboard(callbacks);
    this.bindDpad(callbacks);
  }

  public getMoveVector(): { x: number; y: number } {
    let mx = this.joyVec.x;
    let my = this.joyVec.y;
    if (this.keys['w'] || this.keys['arrowup']) my -= 1;
    if (this.keys['s'] || this.keys['arrowdown']) my += 1;
    if (this.keys['a'] || this.keys['arrowleft']) mx -= 1;
    if (this.keys['d'] || this.keys['arrowright']) mx += 1;
    return { x: mx, y: my };
  }

  public reset(): void {
    this.keys = {};
    this.resetDpad();
  }

  private bindKeyboard(cb: InputCallbacks): void {
    window.addEventListener('keydown', (e) => {
      cb.onAnyInteraction();
      const key = e.key.toLowerCase();
      this.keys[key] = true;

      if (e.code === 'Space') {
        e.preventDefault();
        cb.onAttack();
      } else if (key === 'e') {
        cb.onInteract();
      } else if (key === '1') {
        cb.onSkill(1);
      } else if (key === '2') {
        cb.onSkill(2);
      } else if (key === '3') {
        cb.onSkill(3);
      } else if (key === 'q') {
        cb.onQuickPotion();
      } else if (key === 'i' || key === 'b') {
        cb.onToggleInventory();
      } else if (key === 'm' || key === 'j') {
        cb.onToggleQuests();
      } else if (key === 'escape' || key === 'p') {
        cb.onEscape();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.key.toLowerCase()] = false;
    });

    window.addEventListener('blur', () => {
      this.reset();
    });
  }

  private bindDpad(cb: InputCallbacks): void {
    if (!this.dpadContainer) return;

    this.dpadContainer.addEventListener(
      'touchstart',
      (e) => {
        e.preventDefault();
        cb.onAnyInteraction();
        this.joyActive = true;
        this.updateDpad(e.touches[0].clientX, e.touches[0].clientY);
      },
      { passive: false }
    );

    this.dpadContainer.addEventListener(
      'touchmove',
      (e) => {
        e.preventDefault();
        if (this.joyActive) {
          this.updateDpad(e.touches[0].clientX, e.touches[0].clientY);
        }
      },
      { passive: false }
    );

    this.dpadContainer.addEventListener('touchend', () => this.resetDpad());
    this.dpadContainer.addEventListener('touchcancel', () => this.resetDpad());

    this.dpadContainer.addEventListener('mousedown', (e) => {
      cb.onAnyInteraction();
      this.joyActive = true;
      this.updateDpad(e.clientX, e.clientY);
    });

    window.addEventListener('mousemove', (e) => {
      if (this.joyActive) this.updateDpad(e.clientX, e.clientY);
    });

    window.addEventListener('mouseup', () => {
      if (this.joyActive) this.resetDpad();
    });
  }

  private updateDpad(clientX: number, clientY: number): void {
    if (!this.dpadContainer || !this.dpadKnob) return;
    const rect = this.dpadContainer.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width / 2 - 18;

    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    this.dpadKnob.style.transform = `translate(${dx}px, ${dy}px)`;
    this.joyVec.x = dx / maxR;
    this.joyVec.y = dy / maxR;
  }

  private resetDpad(): void {
    this.joyActive = false;
    this.joyVec.x = 0;
    this.joyVec.y = 0;
    if (this.dpadKnob) {
      this.dpadKnob.style.transform = 'translate(0px, 0px)';
    }
  }
}
