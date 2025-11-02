/**
 * Parser Interface Contract
 * 
 * Defines the contract that all parsers must implement to transform
 * input files (Markdown, YAML, TOML, JSON) into canonical AgentSpec format.
 * 
 * @packageDocumentation
 */

import { AgentSpec } from './agentspec-schema';

/**
 * Parser interface for transforming input formats to AgentSpec
 */
export interface Parser {
  /**
   * Unique identifier for this parser
   * @example 'markdown', 'yaml', 'toml', 'json'
   */
  readonly name: string;

  /**
   * File extensions this parser can handle
   * @example ['.md', '.markdown']
   */
  readonly supportedFormats: readonly string[];

  /**
   * Parse input content into AgentSpec
   * 
   * @param content - Raw file content as string
   * @param filePath - Path to source file (for error reporting)
   * @returns Validated AgentSpec object
   * @throws {ParserError} If content is malformed or doesn't match schema
   * 
   * @example
   * ```typescript
   * const parser = new MarkdownParser();
   * const spec = parser.parse(markdownContent, 'AGENTS.md');
   * ```
   */
  parse(content: string, filePath: string): AgentSpec;

  /**
   * Check if this parser can handle the given file
   * 
   * @param filePath - Path to file
   * @returns true if parser supports this file extension
   * 
   * @example
   * ```typescript
   * parser.canParse('agents.md') // true
   * parser.canParse('agents.yaml') // false
   * ```
   */
  canParse(filePath: string): boolean;
}

/**
 * Error thrown during parsing when content is malformed
 */
export class ParserError extends Error {
  constructor(
    message: string,
    /**
     * Line number where error occurred (1-indexed)
     */
    public readonly line?: number,
    /**
     * Column number where error occurred (1-indexed)
     */
    public readonly column?: number,
    /**
     * Source content snippet for context
     */
    public readonly source?: string
  ) {
    super(message);
    this.name = 'ParserError';
    Object.setPrototypeOf(this, ParserError.prototype);
  }

  /**
   * Format error message with location information
   */
  toString(): string {
    let msg = `${this.name}: ${this.message}`;
    if (this.line !== undefined) {
      msg += ` at line ${this.line}`;
      if (this.column !== undefined) {
        msg += `, column ${this.column}`;
      }
    }
    if (this.source) {
      msg += `\n${this.source}`;
    }
    return msg;
  }
}

/**
 * Abstract base class for parsers
 * Provides common functionality like file extension checking
 */
export abstract class BaseParser implements Parser {
  abstract readonly name: string;
  abstract readonly supportedFormats: readonly string[];

  abstract parse(content: string, filePath: string): AgentSpec;

  canParse(filePath: string): boolean {
    const ext = filePath.toLowerCase().match(/\.\w+$/)?.[0] || '';
    return this.supportedFormats.includes(ext);
  }

  /**
   * Helper to create AgentSpec with source info
   */
  protected createSpec(
    partial: Omit<AgentSpec, '_source' | '_validated'>,
    filePath: string,
    format: AgentSpec['_source']['format']
  ): AgentSpec {
    return {
      ...partial,
      _source: {
        format,
        filePath,
        parsedAt: new Date()
      },
      _validated: false
    };
  }
}

/**
 * Parser registry for managing multiple parsers
 */
export interface ParserRegistry {
  /**
   * Register a parser
   */
  register(parser: Parser): void;

  /**
   * Get parser that can handle this file
   * @returns Parser or undefined if no parser found
   */
  getParserForFile(filePath: string): Parser | undefined;

  /**
   * Get all registered parsers
   */
  getAll(): Parser[];
}
