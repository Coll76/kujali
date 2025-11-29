import { RestRegistrar } from '@ngfi/functions';

import { KujaliFunction } from '../../../environments/kujali-func.class';

import { AddNoteToBudgetHandler } from '@app/model/budgetting/notes/budget-notes';

const handler = new AddNoteToBudgetHandler();

/**
 * Firebase Cloud Function to add a note to a budget.
 * 
 * This function is triggered via REST API and executes the AddNoteToBudgetHandler
 * to process the command and persist the note to Firestore.
 * 
 * Expected payload:
 * {
 *   budgetId: string,
 *   noteContent: string,
 *   authorId: string,
 *   orgId: string,
 *   tags?: string[]
 * }
 * 
 * Returns:
 * {
 *   noteId: string,
 *   budgetId: string,
 *   success: boolean,
 *   message: string,
 *   createdAt: Date
 * }
 */
export const addBudgetNote = new KujaliFunction(
  'addBudgetNote',
  new RestRegistrar(),
  [], // No guards for now, add authentication guards here if needed
  handler
).build();