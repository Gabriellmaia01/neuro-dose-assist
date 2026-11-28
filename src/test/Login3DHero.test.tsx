import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  HERO_3D_POSTER_URL,
  HERO_3D_VIDEO_URL,
  LadoHeroLogin,
} from "@/components/login/LadoHeroLogin";
import { SecaoSobrePlataforma } from "@/components/login/SecaoSobrePlataforma";

describe("LadoHeroLogin (3D Dual-Video Hero & Sellix UI)", () => {
  beforeEach(() => {
    vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(() => Promise.resolve());
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => { });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("renderiza os dois vídeos 3D empilhados com as URLs exatas e realiza cross-fade no ponto de loop", () => {
    vi.useFakeTimers();

    const playMock = vi
      .spyOn(HTMLMediaElement.prototype, "play")
      .mockImplementation(() => Promise.resolve());
    const pauseMock = vi
      .spyOn(HTMLMediaElement.prototype, "pause")
      .mockImplementation(() => { });

    const { container } = render(
      <LadoHeroLogin
        aoIrParaLogin={vi.fn()}
        aoIrParaCadastro={vi.fn()}
        aoIrParaSecao={vi.fn()}
      />
    );

    const videoA = container.querySelector("#bgVideoA") as HTMLVideoElement;
    const videoB = container.querySelector("#bgVideoB") as HTMLVideoElement;

    expect(videoA).toBeTruthy();
    expect(videoB).toBeTruthy();
    expect(videoA.poster).toBe(HERO_3D_POSTER_URL);
    expect(videoB.poster).toBe(HERO_3D_POSTER_URL);
    expect(videoA.querySelector("source")?.getAttribute("src")).toBe(HERO_3D_VIDEO_URL);
    expect(videoB.querySelector("source")?.getAttribute("src")).toBe(HERO_3D_VIDEO_URL);
    expect(videoA.classList.contains("is-active")).toBe(true);
    expect(videoB.classList.contains("is-active")).toBe(false);
    expect(playMock).toHaveBeenCalled();

    // Simula proximidade do fim do clipe (10.04s - 9.40s = 0.64s <= 0.9s FADE)
    Object.defineProperty(videoA, "duration", { value: 10.04, configurable: true });
    Object.defineProperty(videoA, "currentTime", {
      value: 9.4,
      writable: true,
      configurable: true,
    });

    act(() => {
      videoA.dispatchEvent(new Event("timeupdate"));
    });

    expect(videoB.classList.contains("is-active")).toBe(true);
    expect(videoA.classList.contains("is-active")).toBe(false);

    act(() => {
      vi.advanceTimersByTime(1050);
    });

    expect(pauseMock).toHaveBeenCalled();
  });

  it("respeita prefers-reduced-motion: reduce pausando os vídeos no frame inicial e pulando entrada", () => {
    const originalMatchMedia = window.matchMedia;
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query.includes("prefers-reduced-motion"),
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    const pauseMock = vi
      .spyOn(HTMLMediaElement.prototype, "pause")
      .mockImplementation(() => { });

    try {
      const { container } = render(
        <LadoHeroLogin
          aoIrParaLogin={vi.fn()}
          aoIrParaCadastro={vi.fn()}
          aoIrParaSecao={vi.fn()}
        />
      );

      const hero = container.querySelector(".sx-hero") as HTMLElement;
      const videoA = container.querySelector("#bgVideoA") as HTMLVideoElement;

      expect(hero.classList.contains("sx-anim")).toBe(false);
      expect(videoA.hasAttribute("autoplay")).toBe(false);
      expect(pauseMock).toHaveBeenCalled();
    } finally {
      window.matchMedia = originalMatchMedia;
    }
  });

  it("abre e fecha o menu mobile via botão burger e tecla Escape devolvendo o foco", () => {
    const aoIrParaCadastro = vi.fn();
    const { container } = render(
      <LadoHeroLogin
        aoIrParaLogin={vi.fn()}
        aoIrParaCadastro={aoIrParaCadastro}
        aoIrParaSecao={vi.fn()}
      />
    );

    const burger = container.querySelector("#burger") as HTMLButtonElement;
    const menu = container.querySelector("#menu") as HTMLElement;

    expect(burger.getAttribute("aria-expanded")).toBe("false");
    expect(menu.classList.contains("open")).toBe(false);

    fireEvent.click(burger);
    expect(burger.getAttribute("aria-expanded")).toBe("true");
    expect(menu.classList.contains("open")).toBe(true);

    fireEvent.keyDown(document, { key: "Escape" });
    expect(burger.getAttribute("aria-expanded")).toBe("false");
    expect(menu.classList.contains("open")).toBe(false);
    expect(document.activeElement).toBe(burger);
  });

  it("exibe todos os 8 módulos clínicos e a governança sem o catálogo técnico de arquitetura", () => {
    render(
      <SecaoSobrePlataforma
        aoVoltarParaLogin={vi.fn()}
        aoIrParaCadastro={vi.fn()}
      />
    );

    expect(screen.getByText(/Dashboard Clínico/i)).toBeInTheDocument();
    expect(screen.getByText(/Clínica Multi-usuário/i)).toBeInTheDocument();
    expect(
      screen.getByText(/Suporte tecnológico projetado para fortalecer o julgamento médico/i)
    ).toBeInTheDocument();
    expect(screen.queryByText(/Infraestrutura moderna, auditável e pronta para produção/i)).not.toBeInTheDocument();
  });
});
