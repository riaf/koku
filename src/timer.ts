import {
    formatDurationSummary,
    formatTimerAnnouncement,
    getDurationMillisecondsFromParts,
    parseTimeInputValue,
} from './timerFormatting';
import {
    DEFAULT_TIMER_SETTINGS,
    THEME_COLOR_BY_MODE,
    normalizeStoredSettings,
    type FontPreset,
    type SoundPreset,
    type Theme,
    type TimerSettings,
} from './timerSettings';

type TimerState = 'idle' | 'running' | 'paused';

class TimerApp {
    private state: TimerState = 'idle';
    private totalMilliseconds: number = 0;
    private remainingMilliseconds: number = 0;
    private startTime: number = 0;
    private pausedTime: number = 0;
    private animationId: number | null = null;
    private audioContext: AudioContext | null = null;
    private soundIntervalId: number | null = null;
    private wakeLock: WakeLockSentinel | null = null;
    private previousFocusedElement: HTMLElement | null = null;
    private lastAnnouncedTimerLabel = '';
    private hasCompletedCycle = false;
    
    // DOM要素
    private timerDisplay: HTMLElement;
    private timerLiveRegion: HTMLElement;
    private startBtn: HTMLButtonElement;
    private resetBtn: HTMLButtonElement;
    private settingsBtn: HTMLButtonElement;
    private settingsModal: HTMLElement;
    private closeModalBtn: HTMLButtonElement;
    private saveSettingsBtn: HTMLButtonElement;
    private timeValidationMessage: HTMLElement;
    private settingsSummary: HTMLElement;
    private completionPanel: HTMLElement;
    private completionSummary: HTMLElement;
    private completionRestartBtn: HTMLButtonElement;
    private completionAdjustBtn: HTMLButtonElement;
    private hoursInput: HTMLInputElement;
    private minutesInput: HTMLInputElement;
    private secondsInput: HTMLInputElement;
    private animationCheckbox: HTMLInputElement;
    private soundSelect: HTMLSelectElement;
    private fontSelect: HTMLSelectElement;
    private presetButtons: NodeListOf<HTMLButtonElement>;
    private themeButtons: NodeListOf<HTMLButtonElement>;
    private fullscreenBtn: HTMLButtonElement;
    private visualFeedbackCheckbox: HTMLInputElement;
    private progressRing: SVGElement;
    private progressBar: SVGCircleElement;

    constructor() {
        // DOM要素の取得
        this.timerDisplay = document.getElementById('timer-display') as HTMLElement;
        this.timerLiveRegion = document.getElementById('timer-live-region') as HTMLElement;
        this.startBtn = document.getElementById('start-btn') as HTMLButtonElement;
        this.resetBtn = document.getElementById('reset-btn') as HTMLButtonElement;
        this.settingsBtn = document.getElementById('settings-btn') as HTMLButtonElement;
        this.settingsModal = document.getElementById('settings-modal') as HTMLElement;
        this.closeModalBtn = document.getElementById('close-modal') as HTMLButtonElement;
        this.saveSettingsBtn = document.getElementById('save-settings') as HTMLButtonElement;
        this.timeValidationMessage = document.getElementById('time-validation-message') as HTMLElement;
        this.settingsSummary = document.getElementById('settings-summary') as HTMLElement;
        this.completionPanel = document.getElementById('completion-panel') as HTMLElement;
        this.completionSummary = document.getElementById('completion-summary') as HTMLElement;
        this.completionRestartBtn = document.getElementById('completion-restart-btn') as HTMLButtonElement;
        this.completionAdjustBtn = document.getElementById('completion-adjust-btn') as HTMLButtonElement;
        this.hoursInput = document.getElementById('hours-input') as HTMLInputElement;
        this.minutesInput = document.getElementById('minutes-input') as HTMLInputElement;
        this.secondsInput = document.getElementById('seconds-input') as HTMLInputElement;
        this.animationCheckbox = document.getElementById('animation-checkbox') as HTMLInputElement;
        this.soundSelect = document.getElementById('sound-select') as HTMLSelectElement;
        this.fontSelect = document.getElementById('font-select') as HTMLSelectElement;
        this.presetButtons = document.querySelectorAll('.preset-btn') as NodeListOf<HTMLButtonElement>;
        this.themeButtons = document.querySelectorAll('.theme-btn') as NodeListOf<HTMLButtonElement>;
        this.fullscreenBtn = document.getElementById('fullscreen-btn') as HTMLButtonElement;
        this.visualFeedbackCheckbox = document.getElementById('visual-feedback-checkbox') as HTMLInputElement;
        this.progressRing = document.getElementById('progress-ring') as unknown as SVGElement;
        this.progressBar = document.getElementById('progress-bar') as unknown as SVGCircleElement;

        this.init();
    }

    private init(): void {
        // 設定の読み込み
        const initialSettings = this.loadSettings();
        
        // テーマの初期化
        this.initTheme(initialSettings);
        
        // イベントリスナーの設定
        this.startBtn.addEventListener('click', () => {
            if (this.state === 'idle') {
                this.start();
            } else {
                this.togglePause();
            }
        });
        this.resetBtn.addEventListener('click', () => this.reset());
        this.fullscreenBtn.addEventListener('click', () => this.toggleFullscreen());
        this.settingsBtn.addEventListener('click', () => this.openSettings());
        this.closeModalBtn.addEventListener('click', () => this.closeSettings());
        this.saveSettingsBtn.addEventListener('click', () => this.saveSettings());
        this.completionRestartBtn.addEventListener('click', () => this.restartCompletedSession());
        this.completionAdjustBtn.addEventListener('click', () => this.openSettingsAfterCompletion());
        
        // モーダルの外側クリックで閉じる
        this.settingsModal.addEventListener('click', (e) => {
            if (e.target === this.settingsModal) {
                this.closeSettings();
            }
        });
        
        // キーボードショートカット
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                if (this.settingsModal.classList.contains('show')) {
                    this.closeSettings();
                } else if (document.fullscreenElement) {
                    this.exitFullscreen();
                }
            } else if (e.key === 'Enter' && this.state === 'idle' && !this.startBtn.disabled) {
                const activeElement = document.activeElement;
                if (!(activeElement instanceof HTMLButtonElement) && !this.settingsModal.classList.contains('show')) {
                    e.preventDefault();
                    this.start();
                }
            } else if (e.key === 'f' || e.key === 'F') {
                e.preventDefault();
                this.toggleFullscreen();
            }
        });
        
        // 全画面状態変更の監視
        document.addEventListener('fullscreenchange', () => this.handleFullscreenChange());
        document.addEventListener('webkitfullscreenchange', () => this.handleFullscreenChange());
        document.addEventListener('mozfullscreenchange', () => this.handleFullscreenChange());
        document.addEventListener('MSFullscreenChange', () => this.handleFullscreenChange());
        
        // システムテーマの変更を監視
        window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
            const selectedTheme = this.getCurrentTheme();
            if (selectedTheme === 'system') {
                this.applyTheme('system');
            }
        });
        
        // テーマボタンのイベントリスナー
        this.themeButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                const theme = btn.getAttribute('data-theme') as Theme;
                this.applyTheme(theme);
                this.updateThemeButtons(theme);
                // 設定を保存
                const settings = this.getCurrentSettings();
                this.persistSettings(settings);
            });
        });
        
        // 時間入力の変更を監視
        [this.hoursInput, this.minutesInput, this.secondsInput].forEach(input => {
            input.addEventListener('input', () => {
                this.updateDisplay();
                this.updateTimeValidationState();
                this.updateSettingsSummary();
            });
            input.addEventListener('change', () => {
                this.updateDisplay();
                this.updateTimeValidationState();
                this.updateSettingsSummary();
            });
        });

        this.presetButtons.forEach((button) => {
            button.addEventListener('click', () => {
                if (this.state !== 'idle') {
                    return;
                }

                this.applyPreset(button);
            });
        });
        
        // フォント変更の監視
        this.fontSelect.addEventListener('change', () => {
            this.applyFont(this.fontSelect.value as FontPreset);
        });
        
        // タイマー表示の初期化
        this.updateDisplay();
        this.updateTimeValidationState();
        this.updateSettingsSummary();
        this.updateCompletionState();
        this.updateButtonStates();
        this.checkFullscreenSupport();
        this.updateFullscreenButton();
        this.initProgressBar();
    }

    private loadSettings(): TimerSettings {
        const settings = this.readStoredSettings();
        this.hoursInput.value = settings.hours.toString();
        this.minutesInput.value = settings.minutes.toString();
        this.secondsInput.value = settings.seconds.toString();
        this.animationCheckbox.checked = settings.enableAnimation;
        this.soundSelect.value = settings.soundPreset;
        this.fontSelect.value = settings.fontPreset;
        this.visualFeedbackCheckbox.checked = settings.enableVisualFeedback;

        return settings;
    }

    private saveSettings(): void {
        const settings = this.getCurrentSettings();
        this.hasCompletedCycle = false;
        this.updateCompletionState();
        this.persistSettings(settings);
        this.applyTheme(settings.theme);
        this.updateThemeButtons(settings.theme);
        this.applyFont(settings.fontPreset);
        this.updateDisplay();
        this.closeSettings();
    }

    private getCurrentTheme(): Theme {
        const activeBtn = Array.from(this.themeButtons).find(btn => btn.classList.contains('active'));
        return (activeBtn?.getAttribute('data-theme') as Theme) || 'system';
    }

    private initTheme(settings: TimerSettings): void {
        this.applyTheme(settings.theme);
        this.updateThemeButtons(settings.theme);
        this.applyFont(settings.fontPreset);
    }
    
    private updateThemeButtons(activeTheme: Theme): void {
        this.themeButtons.forEach(btn => {
            const theme = btn.getAttribute('data-theme');
            if (theme === activeTheme) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });
    }
    
    private getCurrentSettings(): TimerSettings {
        return {
            hours: this.parseTimeInput(this.hoursInput),
            minutes: this.parseTimeInput(this.minutesInput),
            seconds: this.parseTimeInput(this.secondsInput),
            enableAnimation: this.animationCheckbox.checked,
            soundPreset: this.soundSelect.value as SoundPreset,
            theme: this.getCurrentTheme(),
            fontPreset: this.fontSelect.value as FontPreset,
            enableVisualFeedback: this.visualFeedbackCheckbox.checked
        };
    }

    private readStoredSettings(): TimerSettings {
        const savedSettings = localStorage.getItem('timerSettings');
        if (!savedSettings) {
            return { ...DEFAULT_TIMER_SETTINGS };
        }

        try {
            const parsed = JSON.parse(savedSettings);
            return normalizeStoredSettings(parsed);
        } catch {
            localStorage.removeItem('timerSettings');
            return { ...DEFAULT_TIMER_SETTINGS };
        }
    }

    private persistSettings(settings: TimerSettings): void {
        localStorage.setItem('timerSettings', JSON.stringify(settings));
    }

    private applyTheme(theme: Theme): void {
        const body = document.body;
        
        if (theme === 'system') {
            body.removeAttribute('data-theme');
        } else {
            body.setAttribute('data-theme', theme);
        }

        this.updateThemeColor(theme);
    }
    
    private applyFont(font: FontPreset): void {
        if (font === 'digital') {
            this.timerDisplay.classList.add('font-digital');
        } else {
            this.timerDisplay.classList.remove('font-digital');
        }
    }

    private openSettings(): void {
        this.previousFocusedElement = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        this.settingsModal.classList.add('show');
        this.updateTimeValidationState();
        this.updateSettingsSummary();
        requestAnimationFrame(() => this.hoursInput.focus());
    }

    private closeSettings(): void {
        this.settingsModal.classList.remove('show');
        this.previousFocusedElement?.focus();
        this.previousFocusedElement = null;
    }

    private start(): void {
        if (this.state === 'idle') {
            this.hasCompletedCycle = false;
            this.updateCompletionState();

            // 時間設定を取得
            this.totalMilliseconds = this.getConfiguredDurationMilliseconds();
            
            if (this.totalMilliseconds === 0) {
                this.openSettings();
                this.updateTimeValidationState();
                return;
            }
            
            this.remainingMilliseconds = this.totalMilliseconds;
            this.startTime = performance.now();
            this.state = 'running';
            
            // サウンドとアニメーション停止（タイマー再開始時）
            this.stopRepeatSound();
            this.stopRepeatAnimation();
            
            // Wake Lockを取得
            this.requestWakeLock();
            
            // UI更新
            this.updateButtonStates();
            
            // AudioContextの初期化（初回のみ）
            if (!this.audioContext) {
                this.audioContext = new AudioContext();
                if (this.audioContext.state === 'suspended') {
                    this.audioContext.resume();
                }
            }
            
            // アニメーション開始
            this.animate();
        }
    }

    private togglePause(): void {
        if (this.state === 'running') {
            this.state = 'paused';
            this.pausedTime = performance.now();
            
            if (this.animationId !== null) {
                cancelAnimationFrame(this.animationId);
                this.animationId = null;
            }
            
            // Wake Lockを解放
            this.releaseWakeLock();
            
            this.updateButtonStates();
        } else if (this.state === 'paused') {
            this.state = 'running';
            const pauseDuration = performance.now() - this.pausedTime;
            this.startTime += pauseDuration;
            
            // Wake Lockを再取得
            this.requestWakeLock();
            
            this.updateButtonStates();
            this.animate();
        }
    }

    private reset(): void {
        this.state = 'idle';
        this.remainingMilliseconds = 0;
        this.hasCompletedCycle = false;
        
        if (this.animationId !== null) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }
        
        // Wake Lockを解放
        this.releaseWakeLock();
        
        // サウンド停止
        this.stopRepeatSound();
        
        // アニメーション停止
        this.stopRepeatAnimation();
        
        // UI更新
        this.updateButtonStates();
        this.timerDisplay.classList.remove('pulse');
        this.timerDisplay.classList.remove('emphasis');

        this.updateDisplay();
        this.updateProgressBar();
        this.updateCompletionState();
    }

    private animate(): void {
        const now = performance.now();
        const elapsed = now - this.startTime;
        this.remainingMilliseconds = Math.max(0, this.totalMilliseconds - elapsed);
        
        this.updateDisplay();
        this.updateProgressBar();
        
        if (this.remainingMilliseconds > 0) {
            this.animationId = requestAnimationFrame(() => this.animate());
        } else {
            // タイマー終了
            this.onTimerComplete();
        }
    }

    private updateDisplay(): void {
        let hours: number;
        let minutes: number;
        let seconds: number;
        let milliseconds: number;
        let showMilliseconds = false;
        
        if (this.state === 'idle') {
            // アイドル時は設定値を表示
            hours = this.parseTimeInput(this.hoursInput);
            minutes = this.parseTimeInput(this.minutesInput);
            seconds = this.parseTimeInput(this.secondsInput);
            milliseconds = 0;
        } else {
            // 実行中は残り時間を表示
            const totalSeconds = this.remainingMilliseconds / 1000;
            hours = Math.floor(totalSeconds / 3600);
            minutes = Math.floor((totalSeconds % 3600) / 60);
            seconds = Math.floor(totalSeconds % 60);
            milliseconds = Math.floor((this.remainingMilliseconds % 1000) / 10);
            showMilliseconds = true;
        }
        
        let mainText = '';
        let msText = '';
        
        // 動的にフォーマットを決定
        if (hours > 0) {
            // 1時間以上の場合
            mainText = `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
            this.timerDisplay.style.fontSize = 'clamp(4rem, 15vw, 12rem)';
        } else if (minutes > 0) {
            // 1分以上1時間未満の場合
            mainText = `${minutes}:${seconds.toString().padStart(2, '0')}`;
            this.timerDisplay.style.fontSize = 'clamp(5rem, 20vw, 16rem)';
        } else {
            // 1分未満の場合
            mainText = seconds.toString();
            this.timerDisplay.style.fontSize = 'clamp(6rem, 25vw, 20rem)';
        }
        
        // ミリ秒を追加（実行中のみ）
        if (showMilliseconds && this.state !== 'idle') {
            msText = `.${milliseconds.toString().padStart(2, '0')}`;
        }
        
        // デジタルフォントの場合は各文字を固定幅コンテナに入れる
        const isDigitalFont = this.timerDisplay.classList.contains('font-digital');
        
        if (isDigitalFont) {
            // 数字を一文字ずつ分割して固定幅コンテナに入れる
            const formattedMain = this.formatForDigitalFont(mainText);
            const formattedMs = msText ? this.formatMillisecondsForDigitalFont(msText) : '';
            if (formattedMs) {
                this.timerDisplay.innerHTML = `<span class="timer-main">${formattedMain}</span><span class="timer-ms">${formattedMs}</span>`;
            } else {
                this.timerDisplay.innerHTML = `<span class="timer-main">${formattedMain}</span>`;
            }
        } else {
            // 通常の等幅フォント
            if (msText) {
                this.timerDisplay.innerHTML = `<span class="timer-main">${mainText}</span><span class="timer-ms">${msText}</span>`;
            } else {
                this.timerDisplay.innerHTML = `<span class="timer-main">${mainText}</span>`;
            }
        }

        this.updatePresetButtons();
        this.updateLiveRegion(hours, minutes, seconds);
    }

    private onTimerComplete(): void {
        this.state = 'idle';
        this.hasCompletedCycle = true;
        this.timerLiveRegion.textContent = 'タイマーが終了しました';
        this.lastAnnouncedTimerLabel = 'タイマーが終了しました';
        
        // Wake Lockを解放
        this.releaseWakeLock();
        
        // アニメーション開始（リセットまで継続）
        if (this.animationCheckbox.checked) {
            this.startRepeatAnimation();
        }
        
        // サウンド繰り返し再生開始
        this.startRepeatSound();
        
        // UI更新（サウンド開始後に即座に更新）
        this.updateButtonStates();
        this.updateCompletionState();
        requestAnimationFrame(() => this.completionRestartBtn.focus());
    }

    private playSound(): void {
        if (!this.audioContext || this.soundSelect.value === 'none') return;
        
        const ctx = this.audioContext;
        const now = ctx.currentTime;
        
        switch (this.soundSelect.value) {
            case 'digital':
                this.playDigitalSound(ctx, now);
                break;
            case 'bell':
                this.playBellSound(ctx, now);
                break;
        }
    }

    private playDigitalSound(ctx: AudioContext, startTime: number): void {
        const oscillator = ctx.createOscillator();
        const gainNode = ctx.createGain();
        
        oscillator.type = 'square';
        oscillator.frequency.setValueAtTime(800, startTime);
        
        gainNode.gain.setValueAtTime(0.3, startTime);
        
        // ピピッという音
        for (let i = 0; i < 3; i++) {
            const time = startTime + i * 0.15;
            gainNode.gain.setValueAtTime(0.3, time);
            gainNode.gain.setValueAtTime(0, time + 0.1);
        }
        
        oscillator.connect(gainNode);
        gainNode.connect(ctx.destination);
        
        oscillator.start(startTime);
        oscillator.stop(startTime + 0.5);
    }

    private playBellSound(ctx: AudioContext, startTime: number): void {
        const frequencies = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
        
        frequencies.forEach((freq, index) => {
            const oscillator = ctx.createOscillator();
            const gainNode = ctx.createGain();
            
            oscillator.type = 'sine';
            oscillator.frequency.setValueAtTime(freq, startTime);
            
            const startGain = 0.15 / (index + 1);
            gainNode.gain.setValueAtTime(startGain, startTime);
            gainNode.gain.exponentialRampToValueAtTime(0.001, startTime + 2);
            
            oscillator.connect(gainNode);
            gainNode.connect(ctx.destination);
            
            oscillator.start(startTime + index * 0.05);
            oscillator.stop(startTime + 2);
        });
    }
    
    private startRepeatSound(): void {
        // 既に再生中なら停止
        this.stopRepeatSound();
        
        // 即座に最初の音を再生
        this.playSound();
        
        // 2秒間隔で繰り返し再生
        this.soundIntervalId = window.setInterval(() => {
            this.playSound();
        }, 2000);
    }
    
    private stopRepeatSound(): void {
        if (this.soundIntervalId !== null) {
            clearInterval(this.soundIntervalId);
            this.soundIntervalId = null;
            // サウンド停止後にボタン状態を更新
            this.updateButtonStates();
        }
    }
    
    private startRepeatAnimation(): void {
        // 画面全体の点滅効果
        const flashOverlay = document.getElementById('flash-overlay');
        if (flashOverlay) {
            flashOverlay.classList.add('active');
        }
        
        // タイマー表示の強調アニメーション
        this.timerDisplay.classList.add('emphasis');
    }
    
    private stopRepeatAnimation(): void {
        // 画面全体の点滅効果停止
        const flashOverlay = document.getElementById('flash-overlay');
        if (flashOverlay) {
            flashOverlay.classList.remove('active');
        }
        
        // タイマー表示の強調アニメーション停止
        this.timerDisplay.classList.remove('emphasis');
    }
    
    private formatForDigitalFont(text: string): string {
        // 文字を一つずつ分割して、数字とコロンを区別
        return text.split('').map(char => {
            if (char === ':') {
                return `<span class="timer-separator">${char}</span>`;
            } else {
                return `<span class="timer-digit">${char}</span>`;
            }
        }).join('');
    }
    
    private formatMillisecondsForDigitalFont(text: string): string {
        // ミリ秒部分も文字ごとに固定幅コンテナに入れる
        return text.split('').map(char => {
            if (char === '.') {
                return `<span class="timer-ms-dot">${char}</span>`;
            } else {
                return `<span class="timer-ms-digit">${char}</span>`;
            }
        }).join('');
    }
    
    private updateButtonStates(): void {
        const hasConfiguredDuration = this.getConfiguredDurationMilliseconds() > 0;
        const allowPresetSelection = this.state === 'idle';

        this.presetButtons.forEach((button) => {
            button.disabled = !allowPresetSelection;
        });

        if (this.state === 'idle') {
            // アイドル状態
            this.startBtn.textContent = '▶';
            this.startBtn.disabled = !hasConfiguredDuration;
            if (hasConfiguredDuration) {
                const startLabel = this.hasCompletedCycle ? '同じ時間でもう一度' : 'タイマーを開始';
                this.startBtn.title = startLabel;
                this.startBtn.setAttribute('aria-label', startLabel);
            } else {
                this.startBtn.title = '1秒以上を設定してください';
                this.startBtn.setAttribute('aria-label', '1秒以上を設定してください');
            }
            
            // サウンドまたはアニメーション再生中の場合はリセットボタンを表示
            const flashOverlay = document.getElementById('flash-overlay');
            const isAnimating = flashOverlay && flashOverlay.classList.contains('active');
            if (this.soundIntervalId !== null || isAnimating) {
                this.resetBtn.classList.add('visible');
            } else {
                this.resetBtn.classList.remove('visible');
            }
        } else if (this.state === 'running') {
            // 実行中: 一時停止ボタンとリセットボタンを表示
            this.startBtn.textContent = '⏸';
            this.startBtn.disabled = false;
            this.startBtn.title = '一時停止';
            this.startBtn.setAttribute('aria-label', 'タイマーを一時停止');
            this.resetBtn.classList.add('visible');
        } else if (this.state === 'paused') {
            // 一時停止中: 再開ボタンとリセットボタンを表示
            this.startBtn.textContent = '▶';
            this.startBtn.disabled = false;
            this.startBtn.title = '再開';
            this.startBtn.setAttribute('aria-label', 'タイマーを再開');
            this.resetBtn.classList.add('visible');
        }
    }

    private restartCompletedSession(): void {
        this.start();
    }

    private openSettingsAfterCompletion(): void {
        this.stopRepeatSound();
        this.stopRepeatAnimation();
        this.openSettings();
    }
    
    private toggleFullscreen(): void {
        if (document.fullscreenElement || 
            (document as any).webkitFullscreenElement || 
            (document as any).mozFullScreenElement || 
            (document as any).msFullscreenElement) {
            this.exitFullscreen();
        } else {
            this.enterFullscreen();
        }
    }
    
    private enterFullscreen(): void {
        const elem = document.documentElement;
        
        if (elem.requestFullscreen) {
            elem.requestFullscreen();
        } else if ((elem as any).webkitRequestFullscreen) {
            (elem as any).webkitRequestFullscreen();
        } else if ((elem as any).mozRequestFullScreen) {
            (elem as any).mozRequestFullScreen();
        } else if ((elem as any).msRequestFullscreen) {
            (elem as any).msRequestFullscreen();
        }
    }
    
    private exitFullscreen(): void {
        if (document.exitFullscreen) {
            document.exitFullscreen();
        } else if ((document as any).webkitExitFullscreen) {
            (document as any).webkitExitFullscreen();
        } else if ((document as any).mozCancelFullScreen) {
            (document as any).mozCancelFullScreen();
        } else if ((document as any).msExitFullscreen) {
            (document as any).msExitFullscreen();
        }
    }
    
    private handleFullscreenChange(): void {
        this.updateFullscreenButton();
    }
    
    private updateFullscreenButton(): void {
        const isFullscreen = !!(document.fullscreenElement || 
            (document as any).webkitFullscreenElement || 
            (document as any).mozFullScreenElement || 
            (document as any).msFullscreenElement);
        
        if (isFullscreen) {
            this.fullscreenBtn.innerHTML = '↙';
            this.fullscreenBtn.title = '全画面を終了';
            this.fullscreenBtn.setAttribute('aria-label', '全画面モードを終了');
        } else {
            this.fullscreenBtn.innerHTML = '⛶';
            this.fullscreenBtn.title = '全画面表示';
            this.fullscreenBtn.setAttribute('aria-label', '全画面モードに切り替え');
        }
    }

    private updateThemeColor(theme: Theme): void {
        const themeColorMeta = document.querySelector('meta[name="theme-color"]') as HTMLMetaElement | null;
        if (!themeColorMeta) {
            return;
        }

        const resolvedTheme = theme === 'system'
            ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
            : theme;

        themeColorMeta.content = THEME_COLOR_BY_MODE[resolvedTheme];
    }

    private applyPreset(button: HTMLButtonElement): void {
        this.hoursInput.value = button.dataset.hours ?? '0';
        this.minutesInput.value = button.dataset.minutes ?? '0';
        this.secondsInput.value = button.dataset.seconds ?? '0';
        this.updateDisplay();
        this.updateTimeValidationState();
        this.updateSettingsSummary();
    }

    private updatePresetButtons(): void {
        const currentPresetKey = `${this.hoursInput.value}:${this.minutesInput.value}:${this.secondsInput.value}`;

        this.presetButtons.forEach((button) => {
            const buttonPresetKey = `${button.dataset.hours ?? '0'}:${button.dataset.minutes ?? '0'}:${button.dataset.seconds ?? '0'}`;
            button.classList.toggle('active', currentPresetKey === buttonPresetKey);
        });
    }

    private parseTimeInput(input: HTMLInputElement): number {
        return parseTimeInputValue(input.value);
    }

    private getConfiguredDurationMilliseconds(): number {
        const hours = this.parseTimeInput(this.hoursInput);
        const minutes = this.parseTimeInput(this.minutesInput);
        const seconds = this.parseTimeInput(this.secondsInput);

        return getDurationMillisecondsFromParts(hours, minutes, seconds);
    }

    private updateTimeValidationState(): void {
        const hasConfiguredDuration = this.getConfiguredDurationMilliseconds() > 0;
        const message = hasConfiguredDuration ? '' : '1秒以上を設定してください。';

        this.timeValidationMessage.textContent = message;

        [this.hoursInput, this.minutesInput, this.secondsInput].forEach((input) => {
            input.setAttribute('aria-invalid', hasConfiguredDuration ? 'false' : 'true');
        });

        this.updateButtonStates();
    }

    private updateLiveRegion(hours: number, minutes: number, seconds: number): void {
        const nextLabel = formatTimerAnnouncement(hours, minutes, seconds);
        if (nextLabel === this.lastAnnouncedTimerLabel) {
            return;
        }

        this.timerLiveRegion.textContent = nextLabel;
        this.lastAnnouncedTimerLabel = nextLabel;
    }

    private updateCompletionState(): void {
        if (!this.hasCompletedCycle) {
            this.completionPanel.hidden = true;
            this.completionSummary.textContent = '';
            return;
        }

        const hours = this.parseTimeInput(this.hoursInput);
        const minutes = this.parseTimeInput(this.minutesInput);
        const seconds = this.parseTimeInput(this.secondsInput);
        const durationSummary = formatDurationSummary(hours, minutes, seconds);

        this.completionSummary.textContent = `${durationSummary}のカウントダウンが終わりました。次のアクションを選べます。`;
        this.completionPanel.hidden = false;
    }

    private updateSettingsSummary(): void {
        const hours = this.parseTimeInput(this.hoursInput);
        const minutes = this.parseTimeInput(this.minutesInput);
        const seconds = this.parseTimeInput(this.secondsInput);
        const hasConfiguredDuration = getDurationMillisecondsFromParts(hours, minutes, seconds) > 0;

        if (!hasConfiguredDuration) {
            this.settingsSummary.textContent = '時間を設定すると、ここにセッションの要約が表示されます。';
            return;
        }

        const durationSummary = formatDurationSummary(hours, minutes, seconds);
        this.settingsSummary.textContent = `${durationSummary}のタイマーを調整できます。通知と表示は下でまとめて変更できます。`;
    }
    
    private checkFullscreenSupport(): void {
        // Fullscreen APIのサポートチェック
        const fullscreenEnabled = 
            document.fullscreenEnabled ||
            (document as any).webkitFullscreenEnabled ||
            (document as any).mozFullScreenEnabled ||
            (document as any).msFullscreenEnabled;
        
        // iPhoneの検出（iPadは除外）
        const isIPhone = /iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream;
        
        // PWAモードの検出
        const isPWA = window.matchMedia('(display-mode: standalone)').matches ||
                     (window.navigator as any).standalone === true;
        
        // 全画面がサポートされていない、またはiPhone、またはPWAの場合はボタンを非表示
        if (!fullscreenEnabled || isIPhone || isPWA) {
            this.fullscreenBtn.style.display = 'none';
        } else {
            this.fullscreenBtn.style.display = 'flex';
        }
    }
    
    private initProgressBar(): void {
        const radius = 90;
        const circumference = 2 * Math.PI * radius;
        this.progressBar.style.strokeDasharray = `${circumference}`;
        this.progressBar.style.strokeDashoffset = `${circumference}`;
    }
    
    private updateProgressBar(): void {
        const settings = this.getCurrentSettings();
        
        // 視覚効果が無効な場合は非表示
        if (!settings.enableVisualFeedback || this.state === 'idle') {
            this.progressRing.classList.remove('visible');
            document.body.classList.remove('visual-warning', 'visual-danger');
            this.timerDisplay.classList.remove('visual-warning', 'visual-danger');
            return;
        }
        
        // プログレスバーを表示
        this.progressRing.classList.add('visible');
        
        // 進捗率を計算
        const progress = this.remainingMilliseconds / this.totalMilliseconds;
        const radius = 90;
        const circumference = 2 * Math.PI * radius;
        const offset = circumference * (1 - progress);
        
        this.progressBar.style.strokeDashoffset = `${offset}`;
        
        // 残り時間に応じて色を変更
        this.progressBar.classList.remove('warning', 'danger');
        document.body.classList.remove('visual-warning', 'visual-danger');
        this.timerDisplay.classList.remove('visual-warning', 'visual-danger');
        
        if (progress <= 0.1) {
            // 残り10%以下で赤
            this.progressBar.classList.add('danger');
            document.body.classList.add('visual-danger');
            this.timerDisplay.classList.add('visual-danger');
        } else if (progress <= 0.2) {
            // 残り20%以下で黄色
            this.progressBar.classList.add('warning');
            document.body.classList.add('visual-warning');
            this.timerDisplay.classList.add('visual-warning');
        }
    }
    
    private async requestWakeLock(): Promise<void> {
        if (!('wakeLock' in navigator)) {
            console.log('Wake Lock API はサポートされていません');
            return;
        }
        
        try {
            this.wakeLock = await navigator.wakeLock.request('screen');
            console.log('Wake Lock が取得されました');
            
            // Wake Lockが解放された時の処理
            this.wakeLock.addEventListener('release', () => {
                console.log('Wake Lock が解放されました');
            });
        } catch (err) {
            console.error('Wake Lock の取得に失敗しました:', err);
        }
    }
    
    private releaseWakeLock(): void {
        if (this.wakeLock) {
            this.wakeLock.release();
            this.wakeLock = null;
        }
    }
}

// アプリケーションの初期化
new TimerApp();
