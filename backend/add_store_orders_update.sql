BEGIN;

INSERT INTO permission (key, description)
VALUES ('store_orders:update', 'Update the orders of a store')
ON CONFLICT (key) DO NOTHING;

--we give the owner role permission to process orders and mark them as delivered
INSERT INTO role_permission (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
JOIN permission p ON p.key = 'store_orders:update'
WHERE r.name = 'owner'
  AND r.store_id IS NULL
ON CONFLICT (role_id, permission_id) DO NOTHING;

ALTER TYPE order_status
ADD VALUE IF NOT EXISTS 'out_for_delivery' BEFORE 'completed';

COMMIT;