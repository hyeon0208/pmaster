import { OrderForm } from '@/components/orders/order-form'
import { formatDate } from '@/lib/format-date'
import { orderSchema } from '@/schemas/order-schema'
import { currentUser } from '@/server/auth/session'
import { placeOrderAction } from '@/server/orders/order-actions'
import { listOrders } from '@/server/orders/order-service'

export const ok = OrderForm + formatDate + orderSchema + currentUser + placeOrderAction + listOrders
