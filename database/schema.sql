CREATE TABLE customer (
    customer_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    email VARCHAR(255), 
    address TEXT 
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

    CONSTRAINT chk_measurement_positive
        CHECK (
            (chest IS NULL OR chest > 0) AND
            (waist IS NULL OR waist > 0) AND
            (hip IS NULL OR hip > 0) AND
            (shoulder IS NULL OR shoulder > 0) AND
            (sleeve_length IS NULL OR shoulder > 0) AND
            (shirt_length IS NULL OR shirt_length > 0)
        )
);

CREATE TABLE wearer (
    wearer_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    notes TEXT
); 

CREATE TABLE collection (
    collection_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    collection_name VARCHAR(150) NOT NULL UNIQUE,
    launch_date DATE,
    description TEXT
);