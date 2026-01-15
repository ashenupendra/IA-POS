## 1. Architecture design

```mermaid
graph TD
  A[User Browser] --> B[React Frontend Application]
  B --> C[Express.js Backend API]
  C --> D[PostgreSQL Database]
  C --> E[Docker Container]
  
  subgraph "Frontend Layer"
      B
  end
  
  subgraph "Backend Layer"
      C
  end
  
  subgraph "Data Layer"
      D
  end
  
  subgraph "Infrastructure Layer"
      E
  end
```

## 2. Technology Description
- Frontend: React@18 + tailwindcss@3 + vite
- Initialization Tool: vite-init
- Backend: Node.js@18 + Express@4
- Database: PostgreSQL@14 (Docker container)
- ORM: Prisma@5
- State Management: React Context API + useReducer
- UI Components: HeadlessUI + Heroicons

## 3. Route definitions
| Route | Purpose |
|-------|---------|
| / | Dashboard page, displays system overview and quick actions |
| /login | Login page for staff authentication |
| /menu | Menu management page for viewing and editing menu items |
| /tables | Table management page with visual floor plan |
| /orders | Order creation and management page |
| /billing | Billing and payment processing page |
| /reports | Sales reports and analytics page |
| /admin | Admin panel for user and system management |

## 4. API definitions

### 4.1 Authentication API
```
POST /api/auth/login
```

Request:
| Param Name| Param Type  | isRequired  | Description |
|-----------|-------------|-------------|-------------|
| username  | string      | true        | Staff username or email |
| password  | string      | true        | Staff password |

Response:
| Param Name| Param Type  | Description |
|-----------|-------------|-------------|
| token     | string      | JWT authentication token |
| user      | object      | User details including role and permissions |
| status    | boolean     | Login success status |

Example
```json
{
  "username": "waiter01",
  "password": "securepassword123"
}
```

### 4.2 Menu API
```
GET /api/menu/items
POST /api/menu/items
PUT /api/menu/items/:id
DELETE /api/menu/items/:id
```

### 4.3 Orders API
```
POST /api/orders
GET /api/orders/active
PUT /api/orders/:id/status
```

### 4.4 Tables API
```
GET /api/tables
PUT /api/tables/:id/status
```

### 4.5 Billing API
```
POST /api/billing/generate
POST /api/billing/payment
```

## 5. Server architecture diagram

```mermaid
graph TD
  A[Client / Frontend] --> B[Auth Middleware]
  B --> C[Route Controllers]
  C --> D[Service Layer]
  D --> E[Prisma ORM]
  E --> F[(PostgreSQL)]
  
  C --> G[Validation Layer]
  D --> H[Business Logic]
  
  subgraph Server
      B
      C
      D
      E
      G
      H
  end
```

## 6. Data model

### 6.1 Data model definition
```mermaid
erDiagram
  USER ||--o{ ORDER : creates
  USER ||--o{ TABLE : manages
  ORDER ||--o{ ORDER_ITEM : contains
  MENU_ITEM ||--o{ ORDER_ITEM : included_in
  TABLE ||--o{ ORDER : hosts
  ORDER ||--o{ PAYMENT : processed
  
  USER {
    UUID id PK
    string username UK
    string email UK
    string password_hash
    string role
    boolean is_active
    timestamp created_at
    timestamp updated_at
  }
  
  MENU_ITEM {
    UUID id PK
    string name
    string description
    decimal price
    string category
    boolean is_available
    string image_url
    timestamp created_at
    timestamp updated_at
  }
  
  TABLE {
    UUID id PK
    string table_number UK
    integer capacity
    string status
    UUID assigned_waiter FK
    timestamp created_at
    timestamp updated_at
  }
  
  ORDER {
    UUID id PK
    UUID table_id FK
    UUID waiter_id FK
    string status
    decimal subtotal
    decimal tax_amount
    decimal total_amount
    string special_instructions
    timestamp order_time
    timestamp completed_time
    timestamp created_at
    timestamp updated_at
  }
  
  ORDER_ITEM {
    UUID id PK
    UUID order_id FK
    UUID menu_item_id FK
    integer quantity
    decimal unit_price
    string special_instructions
    timestamp created_at
  }
  
  PAYMENT {
    UUID id PK
    UUID order_id FK
    decimal amount
    string payment_method
    string transaction_id
    string status
    timestamp payment_time
    timestamp created_at
  }
```

### 6.2 Data Definition Language

**Users Table**
```sql
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('admin', 'cashier', 'waiter', 'kitchen')),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
```

**Menu Items Table**
```sql
CREATE TABLE menu_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    price DECIMAL(10,2) NOT NULL CHECK (price >= 0),
    category VARCHAR(100) NOT NULL,
    is_available BOOLEAN DEFAULT true,
    image_url VARCHAR(500),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_menu_items_category ON menu_items(category);
CREATE INDEX idx_menu_items_available ON menu_items(is_available);
CREATE INDEX idx_menu_items_name ON menu_items(name);
```

**Tables Management**
```sql
CREATE TABLE tables (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    table_number VARCHAR(20) UNIQUE NOT NULL,
    capacity INTEGER NOT NULL CHECK (capacity > 0),
    status VARCHAR(20) DEFAULT 'available' CHECK (status IN ('available', 'occupied', 'reserved', 'cleaning')),
    assigned_waiter UUID REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_tables_status ON tables(status);
CREATE INDEX idx_tables_assigned_waiter ON tables(assigned_waiter);
```

**Orders Management**
```sql
CREATE TABLE orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    table_id UUID REFERENCES tables(id) NOT NULL,
    waiter_id UUID REFERENCES users(id) NOT NULL,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'preparing', 'ready', 'served', 'completed', 'cancelled')),
    subtotal DECIMAL(10,2) DEFAULT 0.00,
    tax_amount DECIMAL(10,2) DEFAULT 0.00,
    total_amount DECIMAL(10,2) DEFAULT 0.00,
    special_instructions TEXT,
    order_time TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    completed_time TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_orders_table ON orders(table_id);
CREATE INDEX idx_orders_waiter ON orders(waiter_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_time ON orders(order_time);
```

**Order Items**
```sql
CREATE TABLE order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
    menu_item_id UUID REFERENCES menu_items(id),
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    unit_price DECIMAL(10,2) NOT NULL CHECK (unit_price >= 0),
    special_instructions TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_order_items_order ON order_items(order_id);
CREATE INDEX idx_order_items_menu ON order_items(menu_item_id);
```

**Payments Processing**
```sql
CREATE TABLE payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID REFERENCES orders(id) NOT NULL,
    amount DECIMAL(10,2) NOT NULL CHECK (amount >= 0),
    payment_method VARCHAR(50) NOT NULL CHECK (payment_method IN ('cash', 'card', 'digital')),
    transaction_id VARCHAR(100),
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed', 'refunded')),
    payment_time TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_payments_order ON payments(order_id);
CREATE INDEX idx_payments_method ON payments(payment_method);
CREATE INDEX idx_payments_status ON payments(status);
```

**Initial Data Setup**
```sql
-- Insert default admin user (password: admin123)
INSERT INTO users (username, email, password_hash, role) 
VALUES ('admin', 'admin@restaurant.com', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin');

-- Insert sample menu categories and items
INSERT INTO menu_items (name, description, price, category, is_available) VALUES
('Margherita Pizza', 'Classic tomato and mozzarella pizza', 12.99, 'Main Course', true),
('Caesar Salad', 'Fresh romaine lettuce with caesar dressing', 8.99, 'Appetizer', true),
('Coca Cola', 'Chilled soft drink', 2.99, 'Beverages', true),
('Chocolate Cake', 'Rich chocolate layer cake', 6.99, 'Dessert', true);

-- Insert sample tables
INSERT INTO tables (table_number, capacity, status) VALUES
('T1', 2, 'available'),
('T2', 4, 'available'),
('T3', 6, 'available'),
('T4', 2, 'available'),
('T5', 8, 'available');
```