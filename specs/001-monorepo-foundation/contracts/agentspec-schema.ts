/**
 * AgentSpec Schema Definition
 * 
 * Defines the canonical data structure for AI agent specifications
 * with Zod schema validation.
 * 
 * @packageDocumentation
 */

import { z } from 'zod';

/**
 * Example demonstrating agent usage
 */
export interface Example {
  /**
   * Input provided to the agent
   */
  input: string;

  /**
   * Expected output from the agent
   */
  output: string;

  /**
   * Optional explanation of the example
   */
  explanation?: string;
}

/**
 * Metadata about the agent specification
 */
export interface AgentMetadata {
  /**
   * Semantic version (e.g., "1.0.0")
   */
  version?: string;

  /**
   * Author name or identifier
   */
  author?: string;

  /**
   * Tags for categorization
   */
  tags?: string[];

  /**
   * Creation timestamp
   */
  created?: Date;

  /**
   * Last modification timestamp
   */
  modified?: Date;
}

/**
 * Information about the source file
 */
export interface SourceInfo {
  /**
   * Original file format
   */
  format: 'markdown' | 'yaml' | 'toml' | 'json';

  /**
   * Path to source file
   */
  filePath: string;

  /**
   * When the file was parsed
   */
  parsedAt: Date;
}

/**
 * Canonical AgentSpec structure
 * 
 * This is the central data structure that all parsers produce
 * and all renderers consume.
 */
export interface AgentSpec {
  /**
   * Agent's role/purpose/identity (REQUIRED)
   * Describes what the agent is and its primary function
   * @example "Code review assistant for TypeScript projects"
   */
  role: string;

  /**
   * Behavioral rules and constraints (REQUIRED)
   * Array of rules the agent must follow
   * @example ["Always check for type safety", "Suggest modern ES6+ patterns"]
   */
  rules: string[];

  /**
   * Contextual background information (OPTIONAL)
   * Additional context that helps the agent understand its domain
   */
  context?: string;

  /**
   * Usage examples (OPTIONAL)
   * Demonstrations of agent inputs and expected outputs
   */
  examples?: Example[];

  /**
   * Metadata about the specification (OPTIONAL)
   * Version, author, tags, timestamps
   */
  metadata?: AgentMetadata;

  /**
   * Custom user-defined properties (OPTIONAL)
   * Allows extending the spec with arbitrary data
   */
  custom?: Record<string, unknown>;

  /**
   * Source file information (SYSTEM FIELD)
   * Automatically set by parser
   */
  _source: SourceInfo;

  /**
   * Validation status (SYSTEM FIELD)
   * Set to true after successful schema validation
   */
  _validated: boolean;
}

// ============================================================================
// Zod Schemas for Runtime Validation
// ============================================================================

/**
 * Example schema
 */
export const ExampleSchema = z.object({
  input: z.string(),
  output: z.string(),
  explanation: z.string().optional()
});

/**
 * Metadata schema
 */
export const AgentMetadataSchema = z.object({
  version: z
    .string()
    .regex(/^\d+\.\d+\.\d+$/, 'Version must follow semver format (e.g., 1.0.0)')
    .optional(),
  author: z.string().optional(),
  tags: z.array(z.string()).optional(),
  created: z.date().optional(),
  modified: z.date().optional()
});

/**
 * Source info schema
 */
export const SourceInfoSchema = z.object({
  format: z.enum(['markdown', 'yaml', 'toml', 'json']),
  filePath: z.string(),
  parsedAt: z.date()
});

/**
 * AgentSpec schema for validation
 */
export const AgentSpecSchema = z.object({
  // Required fields
  role: z
    .string()
    .min(1, 'Role is required and must be at least 1 character')
    .max(1000, 'Role must be less than 1000 characters'),

  rules: z
    .array(z.string().min(1, 'Rule cannot be empty'))
    .min(1, 'At least one rule is required'),

  // Optional fields
  context: z
    .string()
    .max(10000, 'Context must be less than 10000 characters')
    .optional(),

  examples: z.array(ExampleSchema).optional(),

  metadata: AgentMetadataSchema.optional(),

  custom: z
    .record(z.unknown())
    .refine(
      (val) => {
        try {
          JSON.stringify(val);
          return true;
        } catch {
          return false;
        }
      },
      { message: 'Custom properties must be JSON-serializable' }
    )
    .optional(),

  // System fields
  _source: SourceInfoSchema,

  _validated: z.boolean()
});

/**
 * TypeScript type inferred from schema
 */
export type AgentSpecType = z.infer<typeof AgentSpecSchema>;

/**
 * Validate an AgentSpec object
 * 
 * @param spec - Object to validate
 * @returns Validated AgentSpec if successful
 * @throws {z.ZodError} If validation fails
 * 
 * @example
 * ```typescript
 * try {
 *   const validSpec = validateAgentSpec(rawSpec);
 *   // Use validSpec safely
 * } catch (error) {
 *   if (error instanceof z.ZodError) {
 *     console.error('Validation errors:', error.errors);
 *   }
 * }
 * ```
 */
export function validateAgentSpec(spec: unknown): AgentSpec {
  const result = AgentSpecSchema.parse(spec);
  return { ...result, _validated: true };
}

/**
 * Safe validation that returns result object instead of throwing
 * 
 * @param spec - Object to validate
 * @returns Object with success boolean and either data or error
 * 
 * @example
 * ```typescript
 * const result = validateAgentSpecSafe(rawSpec);
 * if (result.success) {
 *   console.log('Valid spec:', result.data);
 * } else {
 *   console.error('Invalid spec:', result.error.errors);
 * }
 * ```
 */
export function validateAgentSpecSafe(
  spec: unknown
): z.SafeParseReturnType<unknown, AgentSpec> {
  return AgentSpecSchema.safeParse(spec);
}

/**
 * Create a minimal valid AgentSpec
 * Useful for testing and examples
 * 
 * @param role - Agent role
 * @param rules - Agent rules
 * @returns Minimal valid AgentSpec
 * 
 * @example
 * ```typescript
 * const spec = createMinimalSpec(
 *   'Code reviewer',
 *   ['Check for bugs', 'Suggest improvements']
 * );
 * ```
 */
export function createMinimalSpec(role: string, rules: string[]): AgentSpec {
  return {
    role,
    rules,
    _source: {
      format: 'markdown',
      filePath: 'unknown',
      parsedAt: new Date()
    },
    _validated: false
  };
}

/**
 * Validation error details
 */
export interface ValidationError {
  /**
   * Path to the field with error
   */
  path: string[];

  /**
   * Error message
   */
  message: string;

  /**
   * Error code
   */
  code: string;
}

/**
 * Extract user-friendly validation errors from Zod error
 * 
 * @param error - Zod validation error
 * @returns Array of validation errors
 * 
 * @example
 * ```typescript
 * try {
 *   validateAgentSpec(spec);
 * } catch (error) {
 *   if (error instanceof z.ZodError) {
 *     const errors = extractValidationErrors(error);
 *     errors.forEach(err => {
 *       console.log(`${err.path.join('.')}: ${err.message}`);
 *     });
 *   }
 * }
 * ```
 */
export function extractValidationErrors(error: z.ZodError): ValidationError[] {
  return error.errors.map((err) => ({
    path: err.path.map(String),
    message: err.message,
    code: err.code
  }));
}
