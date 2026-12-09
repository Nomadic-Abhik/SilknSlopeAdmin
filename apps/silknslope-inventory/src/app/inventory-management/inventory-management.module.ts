import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';

import { InventoryManagementRoutingModule } from './inventory-management-routing.module';
import { InventoryManagementComponent } from './inventory-management.component';
import { AddProductComponent } from './components/add-product/add-product.component';
import { ReviewInventoryComponent } from './components/review-inventory/review-inventory.component';

@NgModule({
  declarations: [
    InventoryManagementComponent,
    AddProductComponent,
    ReviewInventoryComponent
  ],
  imports: [
    CommonModule,
    InventoryManagementRoutingModule
  ]
})
export class InventoryManagementModule { }
