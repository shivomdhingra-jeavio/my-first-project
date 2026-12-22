import { AsyncPipe, NgFor, NgIf } from '@angular/common';
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  inject,
  OnDestroy,
  ViewChild,
} from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatPaginator, MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSelectModule } from '@angular/material/select';
import { MatSort, MatSortModule, Sort } from '@angular/material/sort';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { Router, RouterLink } from '@angular/router';
import {
  catchError,
  combineLatest,
  debounceTime,
  distinctUntilChanged,
  map,
  Observable,
  of,
  startWith,
  Subscription,
  tap,
} from 'rxjs';
import { Employee, EmployeeStatus } from '../core/employees/employee.model';
import { EmployeeService } from '../core/employees/employee.service';
import {
  DEFAULT_PAGE_SIZE,
  DEFAULT_SORT_OPTION,
  EMPLOYEE_SORT_OPTIONS,
  EMPLOYEE_STATUSES,
  EmployeeListFilter,
  EmployeeSortOption,
  listDepartments,
  matchesEmployeeFilter,
  pageIndexOfEmployee,
  PAGE_SIZE_OPTIONS,
  resultCountMessage,
  savedEmployeeIdFrom,
  SEARCH_DEBOUNCE_MS,
  sortEmployees,
  sortOptionFor,
  sortStateFor,
  statusLabel,
} from './employee-list-rules';
import { RowLinkDirective } from './row-link.directive';

type EmployeeListView = { status: 'loaded'; departments: string[] } | { status: 'error' };

@Component({
  selector: 'app-employees-page',
  standalone: true,
  imports: [
    NgIf,
    NgFor,
    AsyncPipe,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatTableModule,
    MatSortModule,
    MatPaginatorModule,
    MatButtonModule,
    RouterLink,
    RowLinkDirective,
  ],
  templateUrl: './employees-page.component.html',
  styleUrls: ['./employees-page.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmployeesPageComponent implements OnDestroy {
  private readonly employeeService = inject(EmployeeService);
  private readonly cdr = inject(ChangeDetectorRef);
  /** Set when arriving from a save: that employee's page is opened and the row highlighted. */
  readonly savedEmployeeId: number | null;

  readonly displayedColumns = ['name', 'email', 'department', 'jobTitle', 'status', 'actions'];
  readonly defaultPageSize = DEFAULT_PAGE_SIZE;
  readonly pageSizeOptions = [...PAGE_SIZE_OPTIONS];
  readonly statusLabel = statusLabel;
  readonly statusOptions = EMPLOYEE_STATUSES;
  readonly sortOptions = EMPLOYEE_SORT_OPTIONS;

  readonly searchControl = new FormControl('', { nonNullable: true });
  readonly departmentControl = new FormControl('', { nonNullable: true }); // '' is "All departments"
  readonly sortControl = new FormControl<EmployeeSortOption>(DEFAULT_SORT_OPTION, {
    nonNullable: true,
  });
  readonly statusControl = new FormControl<EmployeeStatus | ''>('', { nonNullable: true }); // '' is "All statuses"

  readonly dataSource = new MatTableDataSource<Employee>([]);

  readonly view$: Observable<EmployeeListView> = this.employeeService.getAll().pipe(
    tap((employees) => (this.dataSource.data = employees)),
    map((employees): EmployeeListView => ({
      status: 'loaded',
      departments: listDepartments(employees),
    })),
    catchError(() => of<EmployeeListView>({ status: 'error' })),
  );

  readonly resultMessage$: Observable<string> = this.dataSource
    .connect()
    .pipe(map(() => resultCountMessage(this.dataSource.filteredData.length)));

  private sortRef?: MatSort;
  private paginatorRef?: MatPaginator;
  private lastPageSize = DEFAULT_PAGE_SIZE;
  private activeFilter: EmployeeListFilter = { search: '', department: null, status: null };

  private readonly filterSubscription: Subscription;

  constructor() {
    // history.state only when there is no current navigation, so a reload or Back never re-highlights an old save.
    const navigation = inject(Router).getCurrentNavigation();
    this.savedEmployeeId = savedEmployeeIdFrom(
      navigation ? navigation.extras.state : history.state,
    );
    this.dataSource.sortData = (data, sort) =>
      sortEmployees(data, sortOptionFor(sort.active, sort.direction));
    this.dataSource.filterPredicate = (employee) =>
      matchesEmployeeFilter(employee, this.activeFilter);

    this.filterSubscription = combineLatest([
      this.searchControl.valueChanges.pipe(
        debounceTime(SEARCH_DEBOUNCE_MS),
        distinctUntilChanged(),
        startWith(''),
      ),
      this.departmentControl.valueChanges.pipe(startWith('')),
      this.statusControl.valueChanges.pipe(startWith<EmployeeStatus | ''>('')),
    ])
      .pipe(
        map(([search, department, status]): EmployeeListFilter => ({
          search,
          department: department === '' ? null : department,
          status: status === '' ? null : status,
        })),
      )
      .subscribe((filter) => this.applyFilter(filter));
  }

  ngOnDestroy(): void {
    this.filterSubscription.unsubscribe();
  }

  @ViewChild(MatSort) set sort(sort: MatSort | undefined) {
    this.sortRef = sort;
    this.dataSource.sort = sort ?? null;
  }

  @ViewChild(MatPaginator) set paginator(paginator: MatPaginator | undefined) {
    this.paginatorRef = paginator;
    // Set the page before the data source reads it.
    this.openSavedEmployeePage(paginator);
    this.dataSource.paginator = paginator ?? null;
  }

  onPageChange(event: PageEvent): void {
    if (event.pageSize !== this.lastPageSize) {
      this.lastPageSize = event.pageSize;
      this.paginatorRef?.firstPage();
    }
  }

  /** The Sort by menu was used: move the table's sort to match. */
  onSortOptionChange(option: EmployeeSortOption): void {
    const sort = this.sortRef;
    if (!sort) {
      return;
    }
    const state = sortStateFor(option);
    sort.active = state.active;
    sort.direction = state.direction;
    sort.sortChange.emit(state);
  }

  /** The table's sort changed (Name header click, or the menu above): keep the menu in step. */
  onSortChange(sort: Sort): void {
    this.sortControl.setValue(sortOptionFor(sort.active, sort.direction));
    this.paginatorRef?.firstPage();
  }

  private openSavedEmployeePage(paginator: MatPaginator | undefined): void {
    if (!paginator || this.savedEmployeeId === null || this.dataSource.data.length === 0) {
      return;
    }
    const pageIndex = pageIndexOfEmployee(
      this.dataSource.data,
      this.savedEmployeeId,
      DEFAULT_PAGE_SIZE,
    );
    if (pageIndex !== null) {
      paginator.pageIndex = pageIndex;
      this.cdr.markForCheck();
    }
  }

  private applyFilter(filter: EmployeeListFilter): void {
    this.activeFilter = filter;
    // A non-empty key: MatTableDataSource skips the predicate when `filter` is ''.
    this.dataSource.filter = JSON.stringify(filter);
    this.paginatorRef?.firstPage();
  }
}
