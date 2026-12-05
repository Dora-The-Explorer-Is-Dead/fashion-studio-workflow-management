-- =====================================================
-- FASHION STUDIO WORKFLOW MANAGEMENT SYSTEM
-- PostgreSQL Database Schema
-- =====================================================


-- =====================================================
-- MODULE 1: CUSTOMERS AND MEASUREMENTS
-- =====================================================

CREATE TABLE customer (
    customer_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    email VARCHAR(255),
    address TEXT
);


CREATE TABLE wearer (
    wearer_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    notes TEXT
);


CREATE TABLE measurement (
    measurement_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    wearer_id INTEGER NOT NULL,
    measurement_date DATE NOT NULL DEFAULT CURRENT_DATE,

    chest NUMERIC(6,2),
    waist NUMERIC(6,2),
    hip NUMERIC(6,2),
    shoulder NUMERIC(6,2),
    sleeve_length NUMERIC(6,2),
    shirt_length NUMERIC(6,2),
    notes TEXT,

    CONSTRAINT fk_measurement_wearer
        FOREIGN KEY (wearer_id)
        REFERENCES wearer(wearer_id),

    CONSTRAINT uq_measurement_wearer
        UNIQUE (measurement_id, wearer_id),

    CONSTRAINT chk_measurement_positive
        CHECK (
            (chest IS NULL OR chest > 0) AND
            (waist IS NULL OR waist > 0) AND
            (hip IS NULL OR hip > 0) AND
            (shoulder IS NULL OR shoulder > 0) AND
            (sleeve_length IS NULL OR sleeve_length > 0) AND
            (shirt_length IS NULL OR shirt_length > 0)
        )
);

-- =====================================================
-- MODULE 2: COLLECTIONS, ARTICLES AND SIZE CHARTS
-- =====================================================

CREATE TABLE collection (
    collection_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    collection_name VARCHAR(150) NOT NULL UNIQUE,
    launch_date DATE,
    description TEXT
);


CREATE TABLE size_chart (
    size_chart_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    chart_name VARCHAR(150) NOT NULL UNIQUE,
    is_standard BOOLEAN NOT NULL DEFAULT FALSE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);


-- Only one chart can be designated as standard.
CREATE UNIQUE INDEX uq_single_standard_chart
ON size_chart (is_standard)
WHERE is_standard = TRUE;


CREATE TABLE article (
    article_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    collection_id INTEGER NOT NULL,
    size_chart_id INTEGER NOT NULL,
    article_name VARCHAR(150) NOT NULL,
    sku VARCHAR(50) NOT NULL UNIQUE,
    description TEXT,
    base_price NUMERIC(12,2),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    CONSTRAINT fk_article_collection
        FOREIGN KEY (collection_id)
        REFERENCES collection(collection_id),

    CONSTRAINT fk_article_size_chart
        FOREIGN KEY (size_chart_id)
        REFERENCES size_chart(size_chart_id),

    CONSTRAINT chk_article_price
        CHECK (base_price IS NULL OR base_price >= 0)
);


CREATE TABLE size_chart_size (
    size_chart_size_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    size_chart_id INTEGER NOT NULL,
    size_label VARCHAR(50) NOT NULL,
    measurements JSONB NOT NULL DEFAULT '{}'::jsonb,

    CONSTRAINT fk_size_chart_size_chart
        FOREIGN KEY (size_chart_id)
        REFERENCES size_chart(size_chart_id),

    CONSTRAINT uq_chart_size_label
        UNIQUE (size_chart_id, size_label),

    CONSTRAINT chk_measurement_object
        CHECK (jsonb_typeof(measurements) = 'object')
);


-- =====================================================
-- MODULE 3: CUSTOMER ORDERS
-- =====================================================

CREATE TABLE customer_order (
    order_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    customer_id INTEGER NOT NULL,
    order_date TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    order_status VARCHAR(30) NOT NULL DEFAULT 'draft',
    required_date DATE,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_order_customer
        FOREIGN KEY (customer_id)
        REFERENCES customer(customer_id),

    CONSTRAINT chk_order_status
        CHECK (
            order_status IN (
                'draft',
                'confirmed',
                'in_production',
                'completed',
                'cancelled'
            )
        )
);


CREATE TABLE dress (
    dress_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    order_id INTEGER NOT NULL,
    wearer_id INTEGER NOT NULL,

    article_id INTEGER,
    size_chart_size_id INTEGER,
    measurement_id INTEGER,

    dress_name VARCHAR(150) NOT NULL,
    sizing_type VARCHAR(20) NOT NULL,

    agreed_price NUMERIC(12,2) NOT NULL,
    required_date DATE,
    design_notes TEXT,

    dress_status VARCHAR(30) NOT NULL DEFAULT 'pending',

    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_dress_order
        FOREIGN KEY (order_id)
        REFERENCES customer_order(order_id),

    CONSTRAINT fk_dress_wearer
        FOREIGN KEY (wearer_id)
        REFERENCES wearer(wearer_id),

    CONSTRAINT fk_dress_article
        FOREIGN KEY (article_id)
        REFERENCES article(article_id),

    CONSTRAINT fk_dress_chart_size
        FOREIGN KEY (size_chart_size_id)
        REFERENCES size_chart_size(size_chart_size_id),

    CONSTRAINT fk_dress_measurement
        FOREIGN KEY (measurement_id, wearer_id)
        REFERENCES measurement(measurement_id, wearer_id),

    CONSTRAINT chk_dress_price
        CHECK (agreed_price >= 0),

    CONSTRAINT chk_dress_sizing_type
        CHECK (sizing_type IN ('standard', 'custom')),

    CONSTRAINT chk_dress_standard_size
        CHECK (
            sizing_type <> 'standard'
            OR size_chart_size_id IS NOT NULL
        ),

    CONSTRAINT chk_dress_status
        CHECK (
            dress_status IN (
                'pending',
                'in_production',
                'completed',
                'cancelled'
            )
        )
);

CREATE TABLE dress_measurement (
    dress_id INTEGER PRIMARY KEY,

    size_label VARCHAR(50),
    source_chart_name VARCHAR(150),

    measurements JSONB NOT NULL,
    notes TEXT,

    recorded_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_dress_measurement_dress
        FOREIGN KEY (dress_id)
        REFERENCES dress(dress_id),

    CONSTRAINT chk_dress_measurement_object
        CHECK (jsonb_typeof(measurements) = 'object'),

    CONSTRAINT chk_dress_measurement_not_empty
        CHECK (measurements <> '{}'::jsonb)
);

CREATE TABLE payment (
    payment_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    order_id INTEGER NOT NULL,

    amount NUMERIC(12,2) NOT NULL,

    payment_date TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    payment_method VARCHAR(30) NOT NULL,

    transaction_reference VARCHAR(150),
    notes TEXT,

    CONSTRAINT fk_payment_order
        FOREIGN KEY (order_id)
        REFERENCES customer_order(order_id),

    CONSTRAINT chk_payment_amount
        CHECK (amount > 0),

    CONSTRAINT chk_payment_method
        CHECK (
            payment_method IN (
                'cash',
                'bank_transfer',
                'card',
                'other'
            )
        )
);