import {
  afterRenderEffect,
  Component,
  ElementRef,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import {
  cache,
  displaySetRegistry,
  Enums as CoreEnums,
  RenderingEngine,
  type PlanarViewport,
} from '@cornerstonejs/core';
import {
  Enums as ToolsEnums,
  LengthTool,
  PanTool,
  StackScrollTool,
  ToolGroupManager,
  WindowLevelTool,
  ZoomTool,
} from '@cornerstonejs/tools';
import { createImageIds } from './create-image-ids';
import { initCornerstone } from './init-cornerstone';

const { MouseBindings } = ToolsEnums;

const renderingEngineId = 'exampleEngine';
const toolGroupId = 'exampleTools';
const viewportId = 'ctSagittal';
const displaySetId = 'ct';
// The part before the colon names the loader that streams the images.
const volumeId = 'cornerstoneStreamingImageVolume:ct';

const series = {
  wadoRsRoot: 'https://d14fa38qiwhyfd.cloudfront.net/dicomweb',
  studyInstanceUid: '1.3.6.1.4.1.14519.5.2.1.7009.2403.334240657131972136850343327463',
  seriesInstanceUid: '1.3.6.1.4.1.14519.5.2.1.7009.2403.226151125820845824875394858561',
};

@Component({
  selector: 'app-cornerstone-viewport',
  template: `
    <p>
      Left button:
      @for (tool of leftButtonTools; track tool.name) {
        <button
          type="button"
          [attr.aria-pressed]="tool.name === leftButtonTool()"
          (click)="selectTool(tool.name)"
        >
          {{ tool.label }}
        </button>
      }
      Wheel: scroll. Right button: zoom. Middle button: pan.
    </p>
    <div #viewport class="viewport" (contextmenu)="$event.preventDefault()"></div>
    <p role="status">{{ message() }}</p>
  `,
  styles: `
    .viewport {
      width: 512px;
      max-width: 100%;
      height: 512px;
      background: black;
    }
    button {
      margin-right: 4px;
    }
    button[aria-pressed='true'] {
      font-weight: bold;
    }
  `,
})
export class CornerstoneViewport {
  private readonly viewportElement = viewChild.required<ElementRef<HTMLDivElement>>('viewport');

  protected readonly leftButtonTools = [
    { name: WindowLevelTool.toolName, label: 'Window level' },
    { name: LengthTool.toolName, label: 'Length' },
  ];
  protected readonly leftButtonTool = signal(WindowLevelTool.toolName);
  protected readonly message = signal('');

  constructor() {
    // Runs when the element is on the page, and again if a hot reload replaces
    // it. The clean-up runs before that, and when the user leaves the page.
    afterRenderEffect((onCleanup) => {
      const element = this.viewportElement().nativeElement;
      onCleanup(untracked(() => this.showSeries(element)));
    });
  }

  protected selectTool(name: string) {
    const toolGroup = ToolGroupManager.getToolGroup(toolGroupId);
    toolGroup?.setToolPassive(this.leftButtonTool());
    toolGroup?.setToolActive(name, { bindings: [{ mouseButton: MouseBindings.Primary }] });
    this.leftButtonTool.set(name);
  }

  /** Shows the series in the element, and returns the function that cleans up. */
  private showSeries(element: HTMLDivElement): () => void {
    initCornerstone();

    const renderingEngine = new RenderingEngine(renderingEngineId);
    renderingEngine.enableElement({
      viewportId,
      element,
      type: CoreEnums.ViewportType.PLANAR,
      defaultOptions: { orientation: CoreEnums.OrientationAxis.SAGITTAL },
    });

    const toolGroup = ToolGroupManager.createToolGroup(toolGroupId)!;
    for (const tool of [WindowLevelTool, LengthTool, PanTool, ZoomTool, StackScrollTool]) {
      toolGroup.addTool(tool.toolName);
    }
    // A passive tool shows its measurements, also those of an earlier visit.
    toolGroup.setToolPassive(LengthTool.toolName);
    const bind = (toolName: string, mouseButton: ToolsEnums.MouseBindings) =>
      toolGroup.setToolActive(toolName, { bindings: [{ mouseButton }] });
    bind(this.leftButtonTool(), MouseBindings.Primary);
    bind(PanTool.toolName, MouseBindings.Auxiliary);
    bind(ZoomTool.toolName, MouseBindings.Secondary);
    bind(StackScrollTool.toolName, MouseBindings.Wheel);
    toolGroup.addViewport(viewportId, renderingEngineId);

    const resizeObserver = new ResizeObserver(() => renderingEngine.resize());
    resizeObserver.observe(element);

    const left = new AbortController();
    this.loadSeries(renderingEngine.getViewport<PlanarViewport>(viewportId), left.signal);

    return () => {
      left.abort();
      resizeObserver.disconnect();
      ToolGroupManager.destroyToolGroup(toolGroupId);
      renderingEngine.destroy();
    };
  }

  private async loadSeries(viewport: PlanarViewport, left: AbortSignal) {
    this.message.set('Loading the images …');
    try {
      // Registered once and kept, so the images are there when the user comes back.
      if (!displaySetRegistry.has(displaySetId)) {
        const imageIds = await createImageIds(series, left);
        displaySetRegistry.add(displaySetId, { imageIds, volumeId });
      }
      await viewport.setDisplaySets({ displaySetId });
      viewport.render();

      // The viewport draws each image as it arrives. This waits for the last one.
      const volume = cache.getVolume(volumeId);
      volume?.load(() => {
        this.message.set(volume.loadStatus?.['loaded'] ? '' : 'Some images could not be loaded.');
      });
    } catch (error) {
      if (left.aborted) return;
      console.error(error);
      this.message.set(`The images could not be loaded. ${(error as Error).message}`);
    }
  }
}
