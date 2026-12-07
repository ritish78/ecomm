--we know when an existing order was placed from its creation time
INSERT INTO order_status_history (
  order_id,
  previous_status,
  new_status,
  changed_by_user_id,
  changed_at
)
SELECT
  id,
  NULL,
  'placed',
  user_id,
  created_at
FROM orders
ON CONFLICT (order_id) WHERE new_status = 'placed' DO NOTHING;