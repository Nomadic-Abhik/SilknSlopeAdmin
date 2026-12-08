import { TestBed } from '@angular/core/testing';
import { ProcurementPaginationComponent } from './procurement-pagination.component';

describe('ProcurementPaginationComponent', () => {
  it('emits page changes and resets to the first page when page size changes', async () => {
    await TestBed.configureTestingModule({
      imports: [ProcurementPaginationComponent]
    }).compileComponents();

    const fixture = TestBed.createComponent(ProcurementPaginationComponent);
    const component = fixture.componentInstance;
    const emitted = jasmine.createSpy('paginationChange');
    component.paginationChange.subscribe(emitted);
    component.pageNumber = 2;
    component.pageSize = 10;
    component.totalCount = 23;
    fixture.detectChanges();

    component.setPage(3);
    component.setPageSize(20);

    expect(emitted.calls.allArgs()).toEqual([
      [{ pageNumber: 3, pageSize: 10 }],
      [{ pageNumber: 1, pageSize: 20 }]
    ]);
  });

  it('keeps pages within range and accepts only the offered page sizes', async () => {
    await TestBed.configureTestingModule({
      imports: [ProcurementPaginationComponent]
    }).compileComponents();

    const fixture = TestBed.createComponent(ProcurementPaginationComponent);
    const component = fixture.componentInstance;
    const emitted = jasmine.createSpy('paginationChange');
    component.paginationChange.subscribe(emitted);
    component.pageNumber = 2;
    component.pageSize = 5;
    component.totalCount = 6;

    component.setPage(3);
    component.setPageSize(15);

    expect(emitted).not.toHaveBeenCalled();
  });
});
