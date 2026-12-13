import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { ManualOrderComponent } from './components/manual-order/manual-order.component';
import { OrderManagementComponent } from './order-management.component';

const routes: Routes = [
  {
    path: '',
    component: OrderManagementComponent
  },
  {
    path: 'manual-order',
    component: ManualOrderComponent
  },
  {
    path: 'manual-order/:orderId',
    component: ManualOrderComponent
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class OrderManagementRoutingModule { }
