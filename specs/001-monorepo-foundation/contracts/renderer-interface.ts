/**
 * Renderer Interface Contract
 * 
 * Defines the contract that all renderers must implement to transform
 * AgentSpec into agent-specific output formats (Cursor, Claude, Copilot, etc.).
 * 
 * @packageDocumentation
 */

import { AgentSpec } from './agentspec-schema';

/**
 * Options for rendering
 */
export interface RenderOptions {
  /**
   * Create backup of existing file before overwriting
   * @default true
   */
  createBackup?: boolean;

  /**
   * Overwrite existing files without prompting
   * @default true
   */
  overwrite?: boolean;

  /**
   * Formatting preferences
   */
  formatting?: FormattingOptions;
}

/**
 * Formatting options for output
 */
export interface FormattingOptions {
  /**
   * Number of spaces for indentation
   * @default 2
   */
  indent?: number;

  /**
   * Maximum line width before wrapping
   * @default 100
   */
  lineWidth?: number;

  /**
   * Preserve newlines from source
   * @default true
   */
  preserveNewlines?: boolean;
}

/**
 * Result of a render operation
 */
export interface RenderResult {
  /**
   * Whether rendering succeeded
   */
  success: boolean;

  /**
   * Path to output file (if successful)
   */
  outputPath?: string;

  /**
   * Path to backup file (if created)
   */
  backupPath?: string;

  /**
   * Error that occurred (if failed)
   */
  error?: Error;

  /**
   * Number of bytes written (if successful)
   */
  bytesWritten?: number;

  /**
   * Duration in milliseconds
   */
  duration?: number;
}

/**
 * Renderer interface for transforming AgentSpec to agent-specific formats
 */
export interface Renderer {
  /**
   * Unique identifier for this renderer
   * @example 'cursor', 'claude', 'copilot'
   */
  readonly name: string;

  /**
   * File extension or path for output
   * @example '.cursor/rules', '.claude/instructions'
   */
  readonly fileExtension: string;

  /**
   * Human-readable description
   * @example 'Cursor IDE agent rules'
   */
  readonly description: string;

  /**
   * Render AgentSpec to string format
   * 
   * @param spec - Validated AgentSpec to render
   * @returns Rendered content as string
   * @throws {RendererError} If rendering fails
   * 
   * @example
   * ```typescript
   * const renderer = new CursorRenderer();
   * const output = renderer.render(agentSpec);
   * ```
   */
  render(spec: AgentSpec): string;

  /**
   * Render AgentSpec and write to file
   * 
   * @param spec - AgentSpec to render
   * @param outputPath - Path where file will be written
   * @param options - Rendering options
   * @returns Result of render operation
   * 
   * @example
   * ```typescript
   * const result = await renderer.renderToFile(
   *   spec,
   *   '.cursor/rules',
   *   { createBackup: true }
   * );
   * ```
   */
  renderToFile(
    spec: AgentSpec,
    outputPath: string,
    options?: RenderOptions
  ): Promise<RenderResult>;
}

/**
 * Error thrown during rendering
 */
export class RendererError extends Error {
  constructor(
    message: string,
    /**
     * Name of renderer that failed
     */
    public readonly rendererName: string,
    /**
     * Stage where error occurred
     */
    public readonly stage: 'validation' | 'render' | 'write',
    /**
     * Original error if available
     */
    public readonly cause?: Error
  ) {
    super(message);
    this.name = 'RendererError';
    Object.setPrototypeOf(this, RendererError.prototype);
  }

  toString(): string {
    return `${this.name} [${this.rendererName}] at ${this.stage}: ${this.message}`;
  }
}

/**
 * Abstract base class for renderers
 * Provides common functionality like validation, backup, file writing
 */
export abstract class BaseRenderer implements Renderer {
  abstract readonly name: string;
  abstract readonly fileExtension: string;
  abstract readonly description: string;

  abstract render(spec: AgentSpec): string;

  async renderToFile(
    spec: AgentSpec,
    outputPath: string,
    options: RenderOptions = {}
  ): Promise<RenderResult> {
    const start = Date.now();
    const opts = {
      createBackup: true,
      overwrite: true,
      ...options
    };

    try {
      // Validate spec
      if (!spec._validated) {
        throw new RendererError(
          'AgentSpec must be validated before rendering',
          this.name,
          'validation'
        );
      }

      // Create backup if file exists
      let backupPath: string | undefined;
      if (opts.createBackup) {
        backupPath = await this.backup(outputPath);
      }

      // Render content
      const content = this.render(spec);

      // Write to file
      await this.writeFile(outputPath, content);

      const bytesWritten = Buffer.byteLength(content, 'utf-8');

      return {
        success: true,
        outputPath,
        backupPath,
        bytesWritten,
        duration: Date.now() - start
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error : new Error(String(error)),
        duration: Date.now() - start
      };
    }
  }

  /**
   * Create backup of existing file
   * @returns Path to backup file or undefined if no backup created
   */
  protected async backup(filePath: string): Promise<string | undefined> {
    // Implementation depends on FileSystemBridge
    // Will be implemented in actual code
    return undefined;
  }

  /**
   * Write content to file
   */
  protected async writeFile(filePath: string, content: string): Promise<void> {
    // Implementation depends on FileSystemBridge
    // Will be implemented in actual code
  }

  /**
   * Helper to format content with options
   */
  protected formatContent(
    content: string,
    formatting?: FormattingOptions
  ): string {
    if (!formatting) return content;

    let result = content;

    // Apply line width wrapping
    if (formatting.lineWidth) {
      // Simple word-wrap implementation
      result = result
        .split('\n')
        .map(line => this.wrapLine(line, formatting.lineWidth!))
        .join('\n');
    }

    // Preserve or normalize newlines
    if (!formatting.preserveNewlines) {
      result = result.replace(/\n{3,}/g, '\n\n');
    }

    return result;
  }

  private wrapLine(line: string, width: number): string {
    if (line.length <= width) return line;

    const words = line.split(' ');
    const lines: string[] = [];
    let currentLine = '';

    for (const word of words) {
      if ((currentLine + ' ' + word).length <= width) {
        currentLine += (currentLine ? ' ' : '') + word;
      } else {
        if (currentLine) lines.push(currentLine);
        currentLine = word;
      }
    }

    if (currentLine) lines.push(currentLine);
    return lines.join('\n');
  }
}

/**
 * Renderer registry for managing multiple renderers
 */
export interface RendererRegistry {
  /**
   * Register a renderer
   */
  register(renderer: Renderer): void;

  /**
   * Unregister a renderer
   */
  unregister(name: string): boolean;

  /**
   * Get renderer by name
   */
  get(name: string): Renderer | undefined;

  /**
   * Get all registered renderers
   */
  getAll(): Renderer[];

  /**
   * Get renderer names
   */
  getNames(): string[];

  /**
   * Check if renderer exists
   */
  has(name: string): boolean;

  /**
   * Clear all renderers
   */
  clear(): void;
}
