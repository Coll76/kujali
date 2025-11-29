/**
 * Command to add a note to a budget.
 * Encapsulates all data needed to perform the add note operation.
 */
export class AddNoteToBudgetCommand {
  constructor(
    public readonly budgetId: string,
    public readonly noteContent: string,
    public readonly authorId: string,
    public readonly orgId: string,
    public readonly createdAt: Date = new Date(),
    public readonly tags?: string[]
  ) {
    // Basic validation in constructor
    if (!budgetId || budgetId.trim() === '') {
      throw new Error('Budget ID is required');
    }
    
    if (!noteContent || noteContent.trim() === '') {
      throw new Error('Note content cannot be empty');
    }
    
    if (!authorId || authorId.trim() === '') {
      throw new Error('Author ID is required');
    }

    if (!orgId || orgId.trim() === '') {
      throw new Error('Organization ID is required');
    }
  }
}

/**
 * Result returned after successfully adding a note to a budget
 */
export interface AddNoteToBudgetResult {
  noteId: string;
  budgetId: string;
  success: boolean;
  message: string;
  createdAt: Date;
}