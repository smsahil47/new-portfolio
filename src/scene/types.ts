/** What a hero scene reports once built, for the "fig. 01" line under the hero. */
export interface SceneInfo {
  count: number;
  unit: string;
  drawCalls: number;
}

export interface SceneOptions {
  canvas: HTMLCanvasElement;
  reducedMotion: boolean;
  /** "high" for desktops, "low" for phones and weak devices. */
  tier: "high" | "low";
  onReady?: (info: SceneInfo) => void;
  /** A short live label for what the scene is showing, for the hero's status line. */
  onStatus?: (status: string) => void;
  onContextLost?: () => void;
}

export interface FocusArea {
  left: number;
  top: number;
  right: number;
  bottom: number;
  /** True when there is no free space and the subject has to sit behind the copy: keep it quiet. */
  behind?: boolean;
}

/** The contract every hero scene implements, so SceneCanvas can host any of them. */
export interface HeroScene {
  resize(width: number, height: number): void;
  /** 0 = the scene as built, 1 = flattened into a plan as the hero scrolls away. */
  setFlat(value: number): void;
  setPointer(clientX: number, clientY: number, rect: DOMRect): void;
  /** The empty part of the hero, in canvas pixels, where the scene should put its subject. */
  setFocus?(area: FocusArea): void;
  /** Optional reaction to a click or tap. */
  burst?(clientX: number, clientY: number, rect: DOMRect): void;
  setVisible(visible: boolean): void;
  start(): void;
  stop(): void;
  dispose(): void;
}
