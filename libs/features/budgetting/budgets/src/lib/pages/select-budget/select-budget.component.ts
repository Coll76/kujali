import { Component, OnInit, ViewChild, inject, computed, effect } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { toSignal } from '@angular/core/rxjs-interop';

import { cloneDeep as ___cloneDeep, flatMap as __flatMap } from 'lodash';
import { combineLatest, map } from 'rxjs';

import { Logger } from '@iote/bricks-angular';

import { Budget, BudgetRecord, BudgetStatus, OrgBudgetsOverview } from '@app/model/finance/planning/budgets';

import { BudgetsStore, OrgBudgetsStore } from '@app/state/finance/budgetting/budgets';

import { CreateBudgetModalComponent } from '../../components/create-budget-modal/create-budget-modal.component';

@Component({
  selector: 'app-select-budget',
  templateUrl: './select-budget.component.html',
  styleUrls: ['./select-budget.component.scss', 
              '../../components/budget-view-styles.scss'],
})
/** List of all active budgets on the system. */
export class SelectBudgetPageComponent implements OnInit
{
  // Inject dependencies using inject() instead of constructor
  private _orgBudgets$$ = inject(OrgBudgetsStore);
  private _budgets$$ = inject(BudgetsStore);
  private _dialog = inject(MatDialog);
  private _logger = inject(Logger);

  // Convert observables to signals
  private overview = toSignal(this._orgBudgets$$.get(), { initialValue: [] as any });
  private sharedBudgets = toSignal(this._budgets$$.get(), { initialValue: [] });

  // Computed signal that combines and transforms the data
  allBudgets = computed(() => {
    const overview = this.overview();
    const budgets = this.sharedBudgets();

    const flattenedOverview = __flatMap(overview);
    const flattenedBudgets = __flatMap(budgets);

    const transformedBudgets = flattenedBudgets.map((budget: any) => {
      budget['endYear'] = budget.startYear + budget.duration - 1;
      return budget;
    });

    return {
      overview: flattenedOverview,
      budgets: transformedBudgets
    };
  });

  showFilter = false;

  ngOnInit() {
    // Setup any side effects using effect() if needed
    effect(() => {
      const budgets = this.allBudgets();
      // Log or perform side effects when budgets change
      this._logger.log(() => `Budgets loaded: ${budgets.budgets.length} budgets available`);
    }, { allowSignalWrites: false });
  }

  applyFilter(event: Event) {
    const filterValue = (event.target as HTMLInputElement).value;
    // Filter logic can be implemented here
  }

  fieldsFilter(value: any) {    
    // Filter logic can be implemented here
  }

  toogleFilter(value: boolean) {
    this.showFilter = value;
  }

  openDialog(parent: Budget | false): void 
  {
    const dialog = this._dialog.open(CreateBudgetModalComponent, {
      height: 'fit-content',
      width: '600px',
      data: parent != null ? parent : false
    });

    // Use effect or observable for dialog afterClosed if needed
    dialog.afterClosed().subscribe(() => {
      // Dialog after action
    });
  }

  /** 
   * @TODO - Review and fix
   * Returns true if the budget can be activated */
  canPromote(record: BudgetRecord) {
    return (record.budget as any).canBeActivated;
  }

  /** Activate budget -> Promote to be used in production */
  setActive(record: BudgetRecord) 
  {
    const toSave = ___cloneDeep(record.budget);

    // Clean up budget record values
    delete (toSave as any).canBeActivated;
    delete (toSave as any).access;

    // Set Active
    toSave.status = BudgetStatus.InUse;

    (<any> record).updating = true;

    // Fire update - this still uses subscribe as it's a write operation
    this._budgets$$.update(toSave)
      .subscribe(() => {
        (<any> record).updating = false;
        this._logger.log(() => `Updated Budget with id ${toSave.id}. Set as an active budget for this org.`);
      });
  }
}