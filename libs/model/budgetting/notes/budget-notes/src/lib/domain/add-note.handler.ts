import { HandlerTools } from '@iote/cqrs';
import { Query } from '@ngfi/firestore-qbuilder';
import { FunctionContext, FunctionHandler } from '@ngfi/functions';

import { Budget } from '@app/model/finance/planning/budgets';
import { AddNoteToBudgetCommand, AddNoteToBudgetResult } from './add-note.command';

/**
 * Generic command handler interface.
 * Defines the contract for all command handlers in the CQRS system.
 * 
 * @template TCommand - The type of command this handler processes
 */
export interface ICommandHandler<TCommand> {
  /**
   * Executes the command and returns a promise
   * @param command - The command to execute
   * @returns Promise that resolves when command is processed
   */
  execute(command: TCommand): Promise<void>;
}

/**
 * Note model representing a budget note in Firestore
 */
interface BudgetNote {
  id: string;
  budgetId: string;
  content: string;
  authorId: string;
  orgId: string;
  createdAt: Date;
  updatedAt: Date;
  tags: string[];
}

/**
 * Repository paths for accessing Firestore collections
 */
const BUDGETS_REPO_PATH = (orgId: string): string => `orgs/${orgId}/budgets`;
const BUDGET_NOTES_REPO_PATH = (orgId: string, budgetId: string): string => 
  `orgs/${orgId}/budgets/${budgetId}/notes`;

/**
 * Handler for AddNoteToBudgetCommand.
 * Extends FunctionHandler to integrate with Firebase Functions infrastructure.
 * 
 * This handler follows the CQRS pattern and is responsible for:
 * 1. Validating the command
 * 2. Verifying the budget exists
 * 3. Creating and persisting the note
 * 4. Returning a result
 */
export class AddNoteToBudgetHandler 
  extends FunctionHandler<AddNoteToBudgetCommand, AddNoteToBudgetResult> 
  implements ICommandHandler<AddNoteToBudgetCommand> 
{
  /**
   * Executes the add note command.
   * 
   * @param command - The command containing note data
   * @param context - Execution context from Firebase Functions
   * @param tools - Handler tools providing access to repositories and logging
   * @returns Promise resolving to the result of the operation
   */
  public async execute(
    command: AddNoteToBudgetCommand, 
    context: FunctionContext, 
    tools: HandlerTools
  ): Promise<AddNoteToBudgetResult> {
    
    tools.Logger.log(() => `[AddNoteToBudgetHandler] Starting to add note to budget: ${command.budgetId}`);

    try {
      // Step 1: Validate command data
      this.validateCommand(command, tools);
      
      // Step 2: Verify budget exists
      const budgetExists = await this.verifyBudgetExists(command.budgetId, command.orgId, tools);
      if (!budgetExists) {
        throw new Error(`Budget with ID ${command.budgetId} not found in organization ${command.orgId}`);
      }
      
      tools.Logger.log(() => `[AddNoteToBudgetHandler] Budget verified, creating note`);
      
      // Step 3: Create note object
      const noteId = this.generateNoteId();
      const note: BudgetNote = {
        id: noteId,
        budgetId: command.budgetId,
        content: command.noteContent.trim(),
        authorId: command.authorId,
        orgId: command.orgId,
        createdAt: command.createdAt,
        updatedAt: command.createdAt,
        tags: command.tags || [],
      };
      
      // Step 4: Get repository and persist note
      const notesRepo = tools.getRepository<BudgetNote>(
        BUDGET_NOTES_REPO_PATH(command.orgId, command.budgetId)
      );
      
      await notesRepo.create(note, noteId);
      
      tools.Logger.log(() => `[AddNoteToBudgetHandler] Note created successfully with ID: ${noteId}`);
      
      // Step 5: Return success result
      return {
        noteId: note.id,
        budgetId: command.budgetId,
        success: true,
        message: 'Note added successfully to budget',
        createdAt: note.createdAt,
      };
      
    } catch (error) {
      // Log error and re-throw with context
      tools.Logger.error(() => `[AddNoteToBudgetHandler] Error adding note to budget: ${error.message}`);
      throw new Error(`Failed to add note to budget: ${error.message}`);
    }
  }
  
  /**
   * Validates the command data beyond constructor validation
   * @param command - Command to validate
   * @param tools - Handler tools for logging
   * @throws Error if validation fails
   */
  private validateCommand(command: AddNoteToBudgetCommand, tools: HandlerTools): void {
    tools.Logger.log(() => `[AddNoteToBudgetHandler] Validating command`);
    
    if (!command) {
      throw new Error('Command cannot be null or undefined');
    }
    
    // Check content length
    if (command.noteContent.length > 5000) {
      throw new Error('Note content exceeds maximum length of 5000 characters');
    }
    
    // Validate content is not just whitespace
    if (command.noteContent.trim().length === 0) {
      throw new Error('Note content cannot be empty or contain only whitespace');
    }
    
    // Validate tags if provided
    if (command.tags && command.tags.length > 20) {
      throw new Error('Maximum of 20 tags allowed per note');
    }
  }
  
  /**
   * Verifies that a budget exists in the specified organization
   * @param budgetId - ID of the budget to verify
   * @param orgId - ID of the organization
   * @param tools - Handler tools providing repository access
   * @returns Promise resolving to true if budget exists, false otherwise
   */
  private async verifyBudgetExists(
    budgetId: string, 
    orgId: string, 
    tools: HandlerTools
  ): Promise<boolean> {
    
    tools.Logger.log(() => `[AddNoteToBudgetHandler] Verifying budget exists: ${budgetId}`);
    
    try {
      const budgetsRepo = tools.getRepository<Budget>(BUDGETS_REPO_PATH(orgId));
      
      // Query for the specific budget
      const budgets = await budgetsRepo.getDocuments(
        new Query().where('id', '==', budgetId)
      );
      
      return budgets && budgets.length > 0;
      
    } catch (error) {
      tools.Logger.error(() => `[AddNoteToBudgetHandler] Error verifying budget: ${error.message}`);
      return false;
    }
  }
  
  /**
   * Generates a unique ID for a new note
   * Uses timestamp and random string for uniqueness
   * @returns Unique note ID
   */
  private generateNoteId(): string {
    const timestamp = Date.now();
    const randomStr = Math.random().toString(36).substring(2, 9);
    return `note_${timestamp}_${randomStr}`;
  }
}