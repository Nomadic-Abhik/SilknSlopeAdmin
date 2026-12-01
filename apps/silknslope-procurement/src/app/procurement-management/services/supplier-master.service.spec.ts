import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { SupplierMasterService } from './supplier-master.service';

describe('SupplierMasterService', () => {
  let service: SupplierMasterService;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        SupplierMasterService,
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });

    service = TestBed.inject(SupplierMasterService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('fetches supplier names from the supplier master API', () => {
    let supplierNames: string[] | undefined;
    service.getSuppliers().subscribe((suppliers) => {
      supplierNames = suppliers;
    });

    const request = httpTestingController.expectOne('http://localhost:5007/api/SupplierMaster');
    expect(request.request.method).toBe('GET');
    request.flush([
      { _id: { $oid: '6b0e37df6284cc4e7cb55da0' }, supplierName: 'Sun Blessed' },
      { _id: { $oid: '6b0e37df6284cc4e7cb55da1' }, supplierName: 'Millatte' }
    ]);

    expect(supplierNames).toEqual(['Sun Blessed', 'Millatte']);
  });
});
