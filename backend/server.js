const express = require('express');
const sql = require('mssql');
const cors = require('cors');
const moment = require('moment');
const multer = require('multer');
const path = require('path');
const bcrypt = require('bcrypt');

const app = express();
const port = 3001;



// SQL Server Configuration
const config = {
  user: "alizeh",
  password: "",
  server: "DESKTOP-TDNDFEM",
  database: "project",
  options: {
    trustServerCertificate: true,
    enableArithAbort: true
  },
  port: 1433
};

// SQL Connection Pool
let pool = null;

async function connectDB() {
  if (pool) return pool;
  try {
    pool = await sql.connect(config);
    console.log("Connected to SQL Server");
    return pool;
  } catch (err) {
    console.error("Database connection error:", err);
    throw err;
  }
}

sql.on('error', err => {
  console.error("SQL Error:", err);
});

// Multer for File Uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'Uploads/');
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  }
});
const upload = multer({ storage });

// Middlewares
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'Uploads')));

// Error Handler
function handleError(res, err) {
  console.error("API Error:", err);
  res.status(500).json({ error: 'Internal server error', details: err.message });
}


// Routes
app.get('/', (req, res) => {
  res.json("HI, I am backend");
});

// Customer Authentication
app.post('/api/auth/customer/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Missing email or password' });
  }
  try {
    const pool = await connectDB();
    const result = await pool.request()
      .input('email', sql.VarChar, email)
      .query('SELECT * FROM CUSTOMER_LOGIN WHERE Email = @email AND Status = \'Active\'');
    if (result.recordset.length === 0) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    const user = result.recordset[0];
    const isPasswordValid = await bcrypt.compare(password, user.C_Password);
    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    const profile = await pool.request()
      .input('c_id', sql.Int, user.C_ID)
      .query('SELECT * FROM UserProfile WHERE UserId = @c_id');
    await pool.request()
      .input('login_id', sql.Int, user.Login_ID)
      .query('UPDATE CUSTOMER_LOGIN SET Last_Login = GETDATE() WHERE Login_ID = @login_id');
    res.json({
      userId: user.C_ID,
      email: user.Email,
      name: profile.recordset[0]?.FullName,
      role: 'customer'
    });
  } catch (err) {
    handleError(res, err);
  }
});
// Middleware to check if user is admin
function isAdmin(req, res, next) {
  const user = req.headers['user'] ? JSON.parse(req.headers['user']) : null;
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: 'Access denied. Admin only.' });
  }
  next();
}
app.get('/api/suppliers', isAdmin, async (req, res) => {
  try {
    const pool = await connectDB();
    const result = await pool.request().query('SELECT * FROM suppliers');
    res.json(result.recordset);
  } catch (err) {
    handleError(res, err);
  }
});
app.post('/api/auth/customer/register', async (req, res) => {
  const { firstName, lastName, email, password, phone, address, age, sex } = req.body;
  if (!firstName || !lastName || !email || !password || !age || !sex) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  try {
    const pool = await connectDB();
    const hashedPassword = await bcrypt.hash(password, 10);
    const customerResult = await pool.request()
      .input('firstName', sql.VarChar, firstName)
      .input('lastName', sql.VarChar, lastName)
      .input('age', sql.Int, age)
      .input('sex', sql.VarChar, sex)
      .input('phone', sql.VarChar, phone)
      .input('email', sql.VarChar, email)
      .input('address', sql.VarChar, address)
      .query(`
        INSERT INTO customer1 (C_FNAME, C_LNAME, C_AGE, C_SEX, C_PHNO, C_MAIL, C_ADDRESS)
        OUTPUT INSERTED.C_ID
        VALUES (@firstName, @lastName, @age, @sex, @phone, @email, @address)
      `);
    const c_id = customerResult.recordset[0].C_ID;
    await pool.request()
      .input('c_id', sql.Int, c_id)
      .input('username', sql.VarChar, email.split('@')[0])
      .input('password', sql.VarChar, hashedPassword)
      .input('email', sql.VarChar, email)
      .query(`
        INSERT INTO CUSTOMER_LOGIN (C_ID, C_Username, C_Password, Email)
        VALUES (@c_id, @username, @password, @email)
      `);
    const profile = await pool.request()
      .input('c_id', sql.Int, c_id)
      .query('SELECT * FROM UserProfile WHERE UserId = @c_id');
    res.status(201).json({
      userId: c_id,
      email,
      name: profile.recordset[0]?.FullName,
      role: 'customer',
      message: 'Customer registered successfully'
    });
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/auth/employee/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Missing email or password' });
  }
  try {
    const pool = await connectDB();
    const result = await pool.request()
      .input('email', sql.VarChar, email)
      .query('SELECT * FROM EMPLOYEE_LOGIN WHERE Email = @email AND Status = \'Active\'');
    console.log('Query result:', result.recordset); // Log query result
    if (result.recordset.length === 0) {
      return res.status(401).json({ error: 'Email not found or account inactive' });
    }
    const employee = result.recordset[0];
    const isPasswordValid = await bcrypt.compare(password, employee.E_Password);
    console.log('Password valid:', isPasswordValid); // Log password check
    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Incorrect password' });
    }
    await pool.request()
      .input('login_id', sql.Int, employee.Login_ID)
      .query('UPDATE EMPLOYEE_LOGIN SET Last_Login = GETDATE() WHERE Login_ID = @login_id');
    const profile = await pool.request()
      .input('e_id', sql.Int, employee.E_ID)
      .query('SELECT E_FNAME + \' \' + E_LNAME AS FullName FROM employee WHERE E_ID = @e_id');
    console.log('Profile result:', profile.recordset); // Log profile query
    if (profile.recordset.length === 0) {
      return res.status(500).json({ error: 'Employee profile not found' });
    }
    res.json({
      employeeId: employee.E_ID,
      email: employee.Email,
      name: profile.recordset[0].FullName,
      role: employee.Role.toLowerCase()
    });
  } catch (err) {
    console.error('Login error:', err);
    handleError(res, err);
  }
});



app.post('/api/sales', async (req, res) => {
  const { userID, items, total, paymentMethod, deliveryAddressID, prescriptionID } = req.body;
  if (!userID || !items || !total || !paymentMethod || !deliveryAddressID) {
      return res.status(400).json({ error: 'Missing required fields' });
  }

  try {
      const pool = await connectDB();

      // Verify stock
      for (const item of items) {
          if (item.Item_Type === 'Medicine') {
              const stock = await pool.request()
                  .input('medID', sql.Int, item.Item_ID)
                  .query('SELECT Med_Qty, Med_Name FROM MEDS1 WHERE Med_ID = @medID');
              if (stock.recordset.length === 0) {
                  return res.status(400).json({ error: `Medicine with ID ${item.Item_ID} not found` });
              }
              if (stock.recordset[0].Med_Qty < item.Quantity) {
                  return res.status(400).json({ error: `Insufficient stock for ${stock.recordset[0].Med_Name} (Available: ${stock.recordset[0].Med_Qty}, Requested: ${item.Quantity})` });
              }
          } else if (item.Item_Type === 'Device') {
              const stock = await pool.request()
                  .input('deviceID', sql.Int, item.Item_ID)
                  .query('SELECT Device_Qty, Device_Name FROM Devices WHERE Device_ID = @deviceID');
              if (stock.recordset.length === 0) {
                  return res.status(400).json({ error: `Device with ID ${item.Item_ID} not found` });
              }
              if (stock.recordset[0].Device_Qty < item.Quantity) {
                  return res.status(400).json({ error: `Insufficient stock for ${stock.recordset[0].Device_Name} (Available: ${stock.recordset[0].Device_Qty}, Requested: ${item.Quantity})` });
              }
          } else if (item.Item_Type === 'WellBeingProduct') {
              const stock = await pool.request()
                  .input('productID', sql.Int, item.Item_ID)
                  .query('SELECT Product_Qty, Product_Name FROM WellBeingProducts WHERE Product_ID = @productID');
              if (stock.recordset.length === 0) {
                  return res.status(400).json({ error: `WellBeing Product with ID ${item.Item_ID} not found` });
              }
              if (stock.recordset[0].Product_Qty < item.Quantity) {
                  return res.status(400).json({ error: `Insufficient stock for ${stock.recordset[0].Product_Name} (Available: ${stock.recordset[0].Product_Qty}, Requested: ${item.Quantity})` });
              }
          } else {
              return res.status(400).json({ error: `Invalid item type: ${item.Item_Type}` });
          }
      }

      // Create Sale
      const saleResult = await pool.request()
          .input('userID', sql.Int, userID)
          .input('total', sql.Decimal(10, 2), total)
          .input('paymentMethod', sql.VarChar, paymentMethod)
          .input('prescriptionID', sql.Int, prescriptionID || null)
          .query(`
              INSERT INTO Sales (C_ID, Tot_Amt, Payment_Method, Prescription_ID, S_Date)
              OUTPUT INSERTED.S_ID
              VALUES (@userID, @total, @paymentMethod, @prescriptionID, GETDATE())
          `);
      const saleID = saleResult.recordset[0].S_ID;

      // Add Sale Items and Update Inventory
      for (const item of items) {
          await pool.request()
              .input('saleID', sql.Int, saleID)
              .input('medID', sql.Int, item.Item_Type === 'Medicine' ? item.Item_ID : null)
              .input('deviceID', sql.Int, item.Item_Type === 'Device' ? item.Item_ID : null)
              .input('productID', sql.Int, item.Item_Type === 'WellBeingProduct' ? item.Item_ID : null)
              .input('quantity', sql.Int, item.Quantity)
              .input('price', sql.Decimal(10, 2), item.Item_Price)
              .input('totalPrice', sql.Decimal(10, 2), item.Total_Price)
              .query(`
                  INSERT INTO SALES_ITEMS (Sale_ID, Med_ID, Device_ID, Product_ID, Sale_Qty, Unit_Price, Tot_Price)
                  VALUES (@saleID, @medID, @deviceID, @productID, @quantity, @price, @totalPrice)
              `);

          if (item.Item_Type === 'Medicine') {
              const inventory = await pool.request()
                  .input('medID', sql.Int, item.Item_ID)
                  .query('SELECT Med_Qty FROM MEDS1 WHERE Med_ID = @medID');
              const previousQty = inventory.recordset[0].Med_Qty;
              await pool.request()
                  .input('medID', sql.Int, item.Item_ID)
                  .input('quantity', sql.Int, item.Quantity)
                  .query(`
                      UPDATE MEDS1
                      SET Med_Qty = Med_Qty - @quantity
                      WHERE Med_ID = @medID
                  `);
              await pool.request()
                  .input('medID', sql.Int, item.Item_ID)
                  .input('changeAmount', sql.Int, -item.Quantity)
                  .input('previousQty', sql.Int, previousQty)
                  .input('newQty', sql.Int, previousQty - item.Quantity)
                  .input('saleID', sql.Int, saleID)
                  .query(`
                      INSERT INTO inventory_log (med_id, Device_ID, Product_ID, change_amount, previous_qty, new_qty, reason, reference_type, reference_id)
                      VALUES (@medID, NULL, NULL, @changeAmount, @previousQty, @newQty, 'Sale to customer', 'Sale', @saleID)
                  `);
          } else if (item.Item_Type === 'Device') {
              const inventory = await pool.request()
                  .input('deviceID', sql.Int, item.Item_ID)
                  .query('SELECT Device_Qty FROM Devices WHERE Device_ID = @deviceID');
              const previousQty = inventory.recordset[0].Device_Qty;
              await pool.request()
                  .input('deviceID', sql.Int, item.Item_ID)
                  .input('quantity', sql.Int, item.Quantity)
                  .query(`
                      UPDATE Devices
                      SET Device_Qty = Device_Qty - @quantity
                      WHERE Device_ID = @deviceID
                  `);
              await pool.request()
                  .input('deviceID', sql.Int, item.Item_ID)
                  .input('changeAmount', sql.Int, -item.Quantity)
                  .input('previousQty', sql.Int, previousQty)
                  .input('newQty', sql.Int, previousQty - item.Quantity)
                  .input('saleID', sql.Int, saleID)
                  .query(`
                      INSERT INTO inventory_log (med_id, Device_ID, Product_ID, change_amount, previous_qty, new_qty, reason, reference_type, reference_id)
                      VALUES (NULL, @deviceID, NULL, @changeAmount, @previousQty, @newQty, 'Sale to customer', 'Sale', @saleID)
                  `);
          } else if (item.Item_Type === 'WellBeingProduct') {
              const inventory = await pool.request()
                  .input('productID', sql.Int, item.Item_ID)
                  .query('SELECT Product_Qty FROM WellBeingProducts WHERE Product_ID = @productID');
              const previousQty = inventory.recordset[0].Product_Qty;
              await pool.request()
                  .input('productID', sql.Int, item.Item_ID)
                  .input('quantity', sql.Int, item.Quantity)
                  .query(`
                      UPDATE WellBeingProducts
                      SET Product_Qty = Product_Qty - @quantity
                      WHERE Product_ID = @productID
                  `);
              await pool.request()
                  .input('productID', sql.Int, item.Item_ID)
                  .input('changeAmount', sql.Int, -item.Quantity)
                  .input('previousQty', sql.Int, previousQty)
                  .input('newQty', sql.Int, previousQty - item.Quantity)
                  .input('saleID', sql.Int, saleID)
                  .query(`
                      INSERT INTO inventory_log (med_id, Device_ID, Product_ID, change_amount, previous_qty, new_qty, reason, reference_type, reference_id)
                      VALUES (NULL, NULL, @productID, @changeAmount, @previousQty, @newQty, 'Sale to customer', 'Sale', @saleID)
                  `);
          }
      }

      // Create Delivery
      const deliveryResult = await pool.request()
          .input('userID', sql.Int, userID)
          .input('saleID', sql.Int, saleID)
          .input('addressID', sql.Int, deliveryAddressID)
          .input('deliveryDate', sql.Date, moment().add(3, 'days').toDate())
          .query(`
              INSERT INTO Delivery (C_ID, S_ID, Delivery_Address_ID, Delivery_Date, Delivery_Time_Slot, Delivery_Status)
              OUTPUT INSERTED.D_ID
              VALUES (@userID, @saleID, @addressID, @deliveryDate, '3PM-6PM', 'Pending')
          `);

      // Clear Cart
      const cartResult = await pool.request()
          .input('userID', sql.Int, userID)
          .query('SELECT Cart_ID FROM Cart WHERE C_ID = @userID');
      if (cartResult.recordset.length > 0) {
          const cartID = cartResult.recordset[0].Cart_ID;
          await pool.request()
              .input('cartID', sql.Int, cartID)
              .query('DELETE FROM Cart_Items WHERE Cart_ID = @cartID');
      }

      res.status(201).json({
          saleId: saleID,
          deliveryId: deliveryResult.recordset[0].D_ID,
          message: 'Order placed successfully',
          estimatedDelivery: moment().add(3, 'days').format('MMMM D, YYYY')
      });
  } catch (err) {
      console.error('Error in /api/sales:', err);
      res.status(500).json({ error: 'Internal server error', details: err.message });
  }
});
// Order History
app.get('/api/sales/customer/:userID', async (req, res) => {
  const userID = req.params.userID;
  try {
    const pool = await connectDB();
    const orders = await pool.request()
      .input('userID', sql.Int, userID)
      .query(`
        SELECT * FROM customer_order_history
        WHERE C_ID = @userID
        ORDER BY OrderDate DESC
      `);
    const result = [];
    for (const order of orders.recordset) {
      const items = await pool.request()
        .input('saleID', sql.Int, order.OrderID)
        .query(`
          SELECT si.Med_ID, m.Med_Name, si.Sale_Qty AS Quantity, si.Unit_Price AS Price,
                 si.Tot_Price AS Total_Price
          FROM SALES_ITEMS si
          JOIN MEDS1 m ON si.Med_ID = m.Med_ID
          WHERE si.Sale_ID = @saleID
        `);
      result.push({
        ...order,
        items: items.recordset
      });
    }
    res.json(result);
  } catch (err) {
    handleError(res, err);
  }
});

// Employee Order Management
app.get('/api/sales/all', async (req, res) => {
  try {
    const pool = await connectDB();
    const orders = await pool.request()
      .query(`
        SELECT s.S_ID AS OrderID, s.C_ID, c.C_FNAME + ' ' + c.C_LNAME AS Customer_Name,
               s.S_Date AS OrderDate, s.Tot_Amt AS TotalAmount, s.Payment_Method,
               s.Payment_Status, d.Delivery_Status, d.Delivery_Date, d.Delivery_Time_Slot
        FROM Sales s
        JOIN customer1 c ON s.C_ID = c.C_ID
        LEFT JOIN Delivery d ON s.S_ID = d.S_ID
        ORDER BY s.S_Date DESC
      `);
    const result = [];
    for (const order of orders.recordset) {
      const items = await pool.request()
        .input('saleID', sql.Int, order.OrderID)
        .query(`
          SELECT si.Med_ID, m.Med_Name, si.Sale_Qty AS Quantity, si.Unit_Price AS Price,
                 si.Tot_Price AS Total_Price
          FROM SALES_ITEMS si
          JOIN MEDS1 m ON si.Med_ID = m.Med_ID
          WHERE si.Sale_ID = @saleID
        `);
      result.push({
        ...order,
        items: items.recordset
      });
    }
    res.json(result);
  } catch (err) {
    handleError(res, err);
  }
});

app.put('/api/sales/:saleID/status', async (req, res) => {
  const { saleID } = req.params;
  const { deliveryStatus, employeeID } = req.body;
  if (!deliveryStatus) {
    return res.status(400).json({ error: 'Missing delivery status' });
  }
  try {
    const pool = await connectDB();
    await pool.request()
      .input('saleID', sql.Int, saleID)
      .input('status', sql.VarChar, deliveryStatus)
      .input('employeeID', sql.Int, employeeID || null)
      .query(`
        UPDATE Delivery
        SET Delivery_Status = @status, E_ID = @employeeID
        WHERE S_ID = @saleID
      `);
    res.json({ message: 'Delivery status updated' });
  } catch (err) {
    handleError(res, err);
  }
});

app.get('/api/medicines/search', async (req, res) => {
  const { name, category } = req.query;
  try {
    const pool = await connectDB();
    let query = `
      SELECT m.Med_ID, m.Med_Name, m.Med_Price, m.Med_Qty, m.Location_Rack,
             m.Image_URL, c.Cat_Name AS Category, 
             d.Description, d.Usage_Instructions, d.Side_Effects, 
             d.Storage_Instructions, d.Manufacturer, d.Expiry_Date, 
             d.Prescription_Required, d.Barcode
      FROM MEDS1 m
      JOIN CATEGRY1 c ON m.Cat_ID = c.Cat_ID
      JOIN Medicine_Details d ON m.Med_ID = d.Med_ID
      WHERE 1=1
    `;
    const request = pool.request();
    if (name) {
      query += ' AND m.Med_Name LIKE @name';
      request.input('name', sql.VarChar, `%${name}%`);
    }
    if (category && category !== 'All') {
      query += ' AND c.Cat_Name = @category';
      request.input('category', sql.VarChar, category);
    }
    const result = await request.query(query);
    res.json(result.recordset);
  } catch (err) {
    handleError(res, err);
  }
});

// Prescriptions
app.get('/api/users/:userId/prescriptions', async (req, res) => {
  const userId = req.params.userId;
  try {
    const pool = await connectDB();
    const result = await pool.request()
      .input('userId', sql.Int, userId)
      .query('SELECT * FROM customer_prescriptions WHERE C_ID = @userId');
    res.json(result.recordset);
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/prescriptions', upload.single('prescription'), async (req, res) => {
  const { userId, doctorName, addressType } = req.body;
  const file = req.file;
  if (!userId || !doctorName || !file || !addressType) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  try {
    const pool = await connectDB();
    const result = await pool.request()
      .input('userId', sql.Int, userId)
      .input('doctorName', sql.VarChar, doctorName)
      .input('uploadDate', sql.DateTime, new Date())
      .input('imagePath', sql.VarChar, `/uploads/${file.filename}`)
      .input('expiryDate', sql.Date, moment().add(30, 'days').toDate())
      .input('addressType', sql.VarChar, addressType)
      .query(`
        INSERT INTO Prescriptions (C_ID, Doctor_Name, Prescription_Image, Upload_Date, Address_Type, Expiry_Date)
        OUTPUT INSERTED.Prescription_ID
        VALUES (@userId, @doctorName, @imagePath, @uploadDate, @addressType, @expiryDate)
      `);
    res.status(201).json({
      prescriptionId: result.recordset[0].Prescription_ID,
      message: 'Prescription uploaded'
    });
  } catch (err) {
    handleError(res, err);
  }
});

// Delivery Addresses
app.get('/api/users/:userId/addresses', async (req, res) => {
  const userId = req.params.userId;
  try {
    const pool = await connectDB();
    const result = await pool.request()
      .input('userId', sql.Int, userId)
      .query('SELECT * FROM Delivery_Addresses WHERE C_ID = @userId');
    res.json(result.recordset);
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/users/:userId/addresses', async (req, res) => {
  const userId = req.params.userId;
  const { addressType, addressLine, city, postalCode } = req.body;
  if (!addressType || !addressLine || !city) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  try {
    const pool = await connectDB();
    const result = await pool.request()
      .input('userId', sql.Int, userId)
      .input('addressType', sql.VarChar, addressType)
      .input('addressLine', sql.VarChar, addressLine)
      .input('city', sql.VarChar, city)
      .input('postalCode', sql.VarChar, postalCode || null)
      .query(`
        INSERT INTO Delivery_Addresses (C_ID, Address_Type, Address_Line, City, Postal_Code)
        OUTPUT INSERTED.Address_ID
        VALUES (@userId, @addressType, @addressLine, @city, @postalCode)
      `);
    res.status(201).json({
      addressId: result.recordset[0].Address_ID,
      message: 'Address added'
    });
  } catch (err) {
    handleError(res, err);
  }
});

app.get('/api/medicines', async (req, res) => {
  try {
    const pool = await connectDB();
    const result = await pool.request().query(`
      SELECT m.Med_ID, m.Med_Name, m.Med_Price, m.Med_Qty, m.Location_Rack,
             m.Image_URL, d.Expiry_Date, d.Prescription_Required, d.Description,
             d.Usage_Instructions, d.Side_Effects, d.Storage_Instructions,
             d.Manufacturer, d.Barcode
      FROM MEDS1 m
      JOIN Medicine_Details d 
      ON m.Med_ID = d.Med_ID
    `);
    res.json(result.recordset);
  } catch (err) {
    handleError(res, err);
  }
});

// Devices Search Endpoint
app.get('/api/devices/search', async (req, res) => {
  const { name } = req.query;
  try {
    const pool = await connectDB();
    let query = `
      SELECT Device_ID, Device_Name, Device_Type, Device_Price, Device_Qty, 
             Location_Rack, Description, Warranty_Period, Image_URL
      FROM Devices
      WHERE 1=1
    `;
    const request = pool.request();
    if (name) {
      query += ' AND Device_Name LIKE @name';
      request.input('name', sql.VarChar, `%${name}%`);
    }
    const result = await request.query(query);
    res.json(result.recordset);
  } catch (err) {
    handleError(res, err);
  }
});

// WellBeingProducts Search Endpoint
app.get('/api/wellbeing/search', async (req, res) => {
  const { name } = req.query;
  try {
    const pool = await connectDB();
    let query = `
      SELECT Product_ID, Product_Name, Product_Type, Product_Price, Product_Qty, 
             Location_Rack, Description, Usage_Instructions, Warranty_Period, Image_URL
      FROM WellBeingProducts
      WHERE 1=1
    `;
    const request = pool.request();
    if (name) {
      query += ' AND Product_Name LIKE @name';
      request.input('name', sql.VarChar, `%${name}%`);
    }
    const result = await request.query(query);
    res.json(result.recordset);
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/cart/add', async (req, res) => {
  console.log('Request body:', req.body);
  const { userID, medID, deviceID, productID, quantity } = req.body;

  // Validate input
  if (!userID || !quantity || (!medID && !deviceID && !productID)) {
    return res.status(400).json({ error: 'Missing required fields', details: { userID, medID, deviceID, productID, quantity } });
  }

  try {
    const pool = await connectDB();

    // Verify user exists
    const userResult = await pool.request()
      .input('userID', sql.Int, userID)
      .query('SELECT C_ID FROM customer1 WHERE C_ID = @userID');
    if (userResult.recordset.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    let price, qty, itemType, itemID, itemName;
    if (medID) {
      const priceResult = await pool.request()
        .input('medID', sql.Int, medID)
        .query('SELECT Med_Price, Med_Qty, Med_Name FROM MEDS1 WHERE Med_ID = @medID');
      if (priceResult.recordset.length === 0) {
        return res.status(404).json({ error: 'Medicine not found' });
      }
      price = priceResult.recordset[0].Med_Price;
      qty = priceResult.recordset[0].Med_Qty;
      itemName = priceResult.recordset[0].Med_Name;
      itemType = 'Medicine';
      itemID = medID;
    } else if (deviceID) {
      const priceResult = await pool.request()
        .input('deviceID', sql.Int, deviceID)
        .query('SELECT Device_Price, Device_Qty, Device_Name FROM Devices WHERE Device_ID = @deviceID');
      if (priceResult.recordset.length === 0) {
        return res.status(404).json({ error: 'Device not found' });
      }
      price = priceResult.recordset[0].Device_Price;
      qty = priceResult.recordset[0].Device_Qty;
      itemName = priceResult.recordset[0].Device_Name;
      itemType = 'Device';
      itemID = deviceID;
    } else if (productID) {
      const priceResult = await pool.request()
        .input('productID', sql.Int, productID)
        .query('SELECT Product_Price, Product_Qty, Product_Name FROM WellBeingProducts WHERE Product_ID = @productID');
      if (priceResult.recordset.length === 0) {
        return res.status(404).json({ error: 'WellBeing Product not found' });
      }
      price = priceResult.recordset[0].Product_Price;
      qty = priceResult.recordset[0].Product_Qty;
      itemName = priceResult.recordset[0].Product_Name;
      itemType = 'WellBeingProduct';
      itemID = productID;
    }

    // Check stock availability
    if (qty < quantity) {
      return res.status(400).json({ error: `Insufficient stock for ${itemName} (Available: ${qty}, Requested: ${quantity})` });
    }

    // Get or create cart
    let cartResult = await pool.request()
      .input('userID', sql.Int, userID)
      .query('SELECT Cart_ID FROM Cart WHERE C_ID = @userID');
    let cartID;
    if (cartResult.recordset.length === 0) {
      cartResult = await pool.request()
        .input('userID', sql.Int, userID)
        .query(`
          INSERT INTO Cart (C_ID)
          OUTPUT INSERTED.Cart_ID
          VALUES (@userID)
        `);
      cartID = cartResult.recordset[0].Cart_ID;
      console.log('Created new cart:', cartID);
    } else {
      cartID = cartResult.recordset[0].Cart_ID;
      console.log('Using existing cart:', cartID);
    }

    // Check for existing item
    const existingItem = await pool.request()
      .input('cartID', sql.Int, cartID)
      .input('medID', sql.Int, medID || null)
      .input('deviceID', sql.Int, deviceID || null)
      .input('productID', sql.Int, productID || null)
      .query(`
        SELECT * FROM Cart_Items 
        WHERE Cart_ID = @cartID 
        AND (Med_ID = @medID OR Device_ID = @deviceID OR Product_ID = @productID)
      `);

    if (existingItem.recordset.length > 0) {
      // Update quantity for existing item
      await pool.request()
        .input('cartID', sql.Int, cartID)
        .input('medID', sql.Int, medID || null)
        .input('deviceID', sql.Int, deviceID || null)
        .input('productID', sql.Int, productID || null)
        .input('quantity', sql.Int, quantity)
        .query(`
          UPDATE Cart_Items
          SET Quantity = Quantity + @quantity
          WHERE Cart_ID = @cartID 
          AND (Med_ID = @medID OR Device_ID = @deviceID OR Product_ID = @productID)
        `);
      console.log(`Updated item in cart: ${itemType} ID ${itemID}, new quantity: ${existingItem.recordset[0].Quantity + quantity}`);
    } else {
      // Insert new item
      await pool.request()
        .input('cartID', sql.Int, cartID)
        .input('medID', sql.Int, medID || null)
        .input('deviceID', sql.Int, deviceID || null)
        .input('productID', sql.Int, productID || null)
        .input('quantity', sql.Int, quantity)
        .input('price', sql.Decimal(10, 2), price)
        .query(`
          INSERT INTO Cart_Items (Cart_ID, Med_ID, Device_ID, Product_ID, Quantity, Price_At_Added)
          VALUES (@cartID, @medID, @deviceID, @productID, @quantity, @price)
        `);
      console.log(`Inserted new item in cart: ${itemType} ID ${itemID}, quantity: ${quantity}`);
    }

    // Fetch updated cart
    const cartItems = await pool.request()
      .input('cartID', sql.Int, cartID)
      .query(`
        SELECT 
          ci.CartItem_ID,
          COALESCE(ci.Med_ID, ci.Device_ID, ci.Product_ID) AS Item_ID,
          COALESCE(m.Med_Name, d.Device_Name, p.Product_Name) AS Item_Name,
          ci.Quantity,
          ci.Price_At_Added AS Item_Price,
          (ci.Quantity * ci.Price_At_Added) AS Total_Price,
          CASE 
            WHEN ci.Med_ID IS NOT NULL THEN 'Medicine'
            WHEN ci.Device_ID IS NOT NULL THEN 'Device'
            WHEN ci.Product_ID IS NOT NULL THEN 'WellBeingProduct'
          END AS Item_Type
        FROM Cart_Items ci
        LEFT JOIN MEDS1 m ON ci.Med_ID = m.Med_ID
        LEFT JOIN Devices d ON ci.Device_ID = d.Device_ID
        LEFT JOIN WellBeingProducts p ON ci.Product_ID = p.Product_ID
        WHERE ci.Cart_ID = @cartID
      `);

    const totalBill = cartItems.recordset.reduce((sum, item) => sum + item.Total_Price, 0);
    console.log('Returning cart:', { items: cartItems.recordset, totalBill });
    res.json({ items: cartItems.recordset, totalBill, message: 'Item added to cart' });
  } catch (err) {
    console.error('Error in /api/cart/add:', err);
    handleError(res, err);
  }
});
app.get('/api/cart/:userID', async (req, res) => {
  const userID = req.params.userID;
  try {
    const pool = await connectDB();
    // Verify user exists
    const userResult = await pool.request()
      .input('userID', sql.Int, userID)
      .query('SELECT C_ID FROM customer1 WHERE C_ID = @userID');
    if (userResult.recordset.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    const cartResult = await pool.request()
      .input('userID', sql.Int, userID)
      .query('SELECT Cart_ID FROM Cart WHERE C_ID = @userID');
    if (cartResult.recordset.length === 0) {
      return res.json({ items: [], totalBill: 0 });
    }
    const cartID = cartResult.recordset[0].Cart_ID;
    const cartItems = await pool.request()
      .input('cartID', sql.Int, cartID)
      .query(`
        SELECT 
          ci.CartItem_ID,
          COALESCE(ci.Med_ID, ci.Device_ID, ci.Product_ID) AS Item_ID,
          COALESCE(m.Med_Name, d.Device_Name, p.Product_Name) AS Item_Name,
          ci.Quantity,
          ci.Price_At_Added AS Item_Price,
          (ci.Quantity * ci.Price_At_Added) AS Total_Price,
          CASE 
            WHEN ci.Med_ID IS NOT NULL THEN 'Medicine'
            WHEN ci.Device_ID IS NOT NULL THEN 'Device'
            WHEN ci.Product_ID IS NOT NULL THEN 'WellBeingProduct'
          END AS Item_Type
        FROM Cart_Items ci
        LEFT JOIN MEDS1 m ON ci.Med_ID = m.Med_ID
        LEFT JOIN Devices d ON ci.Device_ID = d.Device_ID
        LEFT JOIN WellBeingProducts p ON ci.Product_ID = p.Product_ID
        WHERE ci.Cart_ID = @cartID
      `);
    const totalBill = cartItems.recordset.reduce((sum, item) => sum + item.Total_Price, 0);
    res.json({ items: cartItems.recordset, totalBill });
  } catch (err) {
    handleError(res, err);
  }
});

// Authentication middleware with hardcoded fallback
const authenticate = (req, res, next) => {
  try {
    console.log('Auth headers received:', req.headers);
    
    // Default hardcoded user object as fallback
    let user = {
      id: 2,          // Hardcoded ID
      role: 'admin'   // Hardcoded admin role
    };
    
    // Still try to parse the user from headers if available
    if (req.headers.user) {
      try {
        const parsedUser = JSON.parse(req.headers.user);
        console.log('Parsed user:', parsedUser);
        
        // Merge properties but keep hardcoded ID
        Object.assign(user, parsedUser);
        user.id = 2;  // Always use hardcoded ID
      } catch (parseError) {
        console.error('Failed to parse user header:', parseError);
        // Continue with hardcoded user
      }
    } else {
      console.log('No user header provided, using hardcoded user');
    }
    
    req.user = user;
    next();
  } catch (err) {
    console.error('Authentication error:', err);
    res.status(401).json({ error: 'Authentication failed' });
  }
};

// Admin restriction middleware
const restrictToAdmin = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
};

// Then define your routes after all middleware is defined
// New /api/stock/check endpoint (admin-only)
app.get('/api/stock/check', authenticate, restrictToAdmin, async (req, res) => {
  try {
    const { medicineName, category } = req.query;
    const pool = await connectDB();
    let query = 'SELECT MedicineName, Category, RemainingQuantity, Location_Rack FROM StockCheck';
    const params = [];

    // Add filters if provided
    if (medicineName) {
      query += ' WHERE MedicineName LIKE @medicineName';
      params.push({ name: 'medicineName', type: sql.NVarChar, value: `%${medicineName}%` });
    }
    if (category) {
      query += medicineName ? ' AND Category = @category' : ' WHERE Category = @category';
      params.push({ name: 'category', type: sql.NVarChar, value: category });
    }

    // Execute query
    const request = pool.request();
    params.forEach(param => {
      request.input(param.name, param.type, param.value);
    });
    const result = await request.query(query);

    res.json(result.recordset);
  } catch (err) {
    handleError(res, err);
  }
});

// New /api/categories endpoint (for category dropdown)
app.get('/api/categories', authenticate, restrictToAdmin, async (req, res) => {
  try {
    const pool = await connectDB();
    const result = await pool.request().query('SELECT Cat_ID, Cat_Name FROM CATEGRY1');
    res.json(result.recordset);
  } catch (err) {
    handleError(res, err);
  }
});

// Add medicine endpoint (admin-only)
app.post('/api/medicines', authenticate, restrictToAdmin, async (req, res) => {
  try {
    const { medName, medQty, catId, medPrice, locationRack, minStockLevel } = req.body;
    
    // Validate required fields
    if (!medName || !medQty || !catId || !medPrice || !locationRack || !minStockLevel) {
      return res.status(400).json({ error: 'All fields are required' });
    }
    
    const pool = await connectDB();
    const query = `
      INSERT INTO MEDS1 (Med_Name, Med_Qty, Cat_ID, Med_Price, Location_Rack, Min_Stock_Level)
      VALUES (@medName, @medQty, @catId, @medPrice, @locationRack, @minStockLevel);
      SELECT SCOPE_IDENTITY() AS MedId;
    `;
    
    const request = pool.request();
    request.input('medName', sql.NVarChar, medName);
    request.input('medQty', sql.Int, medQty);
    request.input('catId', sql.Int, catId);
    request.input('medPrice', sql.Decimal(10, 2), medPrice);
    request.input('locationRack', sql.NVarChar, locationRack);
    request.input('minStockLevel', sql.Int, minStockLevel);
    
    const result = await request.query(query);
    const medId = result.recordset[0].MedId;
    
    res.status(201).json({ 
      message: 'Medicine added successfully',
      medId: medId
    });
  } catch (err) {
    handleError(res, err);
  }
});

// Remove medicine endpoint (admin-only)
app.delete('/api/medicines/:id', authenticate, restrictToAdmin, async (req, res) => {
  try {
    const medId = req.params.id;
    
    const pool = await connectDB();
    const query = 'DELETE FROM MEDS1 WHERE Med_ID = @medId';
    
    const request = pool.request();
    request.input('medId', sql.Int, medId);
    
    const result = await request.query(query);
    
    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({ error: 'Medicine not found' });
    }
    
    res.json({ message: 'Medicine removed successfully' });
  } catch (err) {
    handleError(res, err);
  }
});

// Get all medicines with category names
app.get('/api/medicines', authenticate, async (req, res) => {
  try {
    const pool = await connectDB();
    const query = `
      SELECT m.Med_ID, m.Med_Name, m.Med_Qty, m.Cat_ID, c.Cat_Name, 
             m.Med_Price, m.Location_Rack, m.Min_Stock_Level
      FROM MEDS1 m
      JOIN CATEGORY c ON m.Cat_ID = c.Cat_ID
      ORDER BY m.Med_Name
    `;
    
    const result = await pool.request().query(query);
    
    res.json(result.recordset);
  } catch (err) {
    handleError(res, err);
  }
});

// Get a single medicine by ID
app.get('/api/medicines/:id', authenticate, async (req, res) => {
  try {
    const medId = req.params.id;
    
    const pool = await connectDB();
    const query = `
      SELECT m.Med_ID, m.Med_Name, m.Med_Qty, m.Cat_ID, c.Cat_Name, 
             m.Med_Price, m.Location_Rack, m.Min_Stock_Level
      FROM MEDS1 m
      JOIN CATEGORY c ON m.Cat_ID = c.Cat_ID
      WHERE m.Med_ID = @medId
    `;
    
    const request = pool.request();
    request.input('medId', sql.Int, medId);
    
    const result = await request.query(query);
    
    if (result.recordset.length === 0) {
      return res.status(404).json({ error: 'Medicine not found' });
    }
    
    res.json(result.recordset[0]);
  } catch (err) {
    handleError(res, err);
  }
});

// Update medicine endpoint (admin-only)
app.put('/api/medicines/:id', authenticate, restrictToAdmin, async (req, res) => {
  try {
    const medId = req.params.id;
    const { medName, medQty, catId, medPrice, locationRack, minStockLevel } = req.body;
    
    // Validate required fields
    if (!medName || !medQty || !catId || !medPrice || !locationRack || !minStockLevel) {
      return res.status(400).json({ error: 'All fields are required' });
    }
    
    const pool = await connectDB();
    const query = `
      UPDATE MEDS1
      SET Med_Name = @medName,
          Med_Qty = @medQty,
          Cat_ID = @catId,
          Med_Price = @medPrice,
          Location_Rack = @locationRack,
          Min_Stock_Level = @minStockLevel
      WHERE Med_ID = @medId
    `;
    
    const request = pool.request();
    request.input('medId', sql.Int, medId);
    request.input('medName', sql.NVarChar, medName);
    request.input('medQty', sql.Int, medQty);
    request.input('catId', sql.Int, catId);
    request.input('medPrice', sql.Decimal(10, 2), medPrice);
    request.input('locationRack', sql.NVarChar, locationRack);
    request.input('minStockLevel', sql.Int, minStockLevel);
    
    const result = await request.query(query);
    
    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({ error: 'Medicine not found' });
    }
    
    res.json({ message: 'Medicine updated successfully' });
  } catch (err) {
    handleError(res, err);
  }
});
// New /api/sales/last-week endpoint (admin-only)
app.get('/api/sales/last-week', authenticate, restrictToAdmin, async (req, res) => {
  try {
    const pool = await connectDB();
    const result = await pool.request().query('SELECT * FROM LastWeekSales');
    res.json(result.recordset);
  } catch (err) {
    handleError(res, err);
  }
});


app.get('/api/employees', authenticate, restrictToAdmin, async (req, res) => {
  try {
    const pool = await connectDB();
    const result = await pool.request().query('SELECT Emp_ID, Emp_Name, Emp_Role, Emp_Email, Emp_Phone FROM Employees');
    res.json(result.recordset);
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/employees', authenticate, restrictToAdmin, async (req, res) => {
  const { empName, empRole, empEmail, empPhone, empPassword } = req.body;
  try {
    const hashedPassword = await bcrypt.hash(empPassword, saltRounds);
    const pool = await connectDB();
    await pool.request()
      .input('Emp_Name', sql.VarChar, empName)
      .input('Emp_Role', sql.VarChar, empRole)
      .input('Emp_Email', sql.VarChar, empEmail)
      .input('Emp_Phone', sql.VarChar, empPhone)
      .input('Emp_Password', sql.VarChar, hashedPassword)
      .query('INSERT INTO Employees (Emp_Name, Emp_Role, Emp_Email, Emp_Phone, Emp_Password) VALUES (@Emp_Name, @Emp_Role, @Emp_Email, @Emp_Phone, @Emp_Password)');
    res.status(201).json({ message: 'Employee added successfully' });
  } catch (err) {
    handleError(res, err);
  }
});

app.put('/api/employees/:id', authenticate, restrictToAdmin, async (req, res) => {
  const { id } = req.params;
  const { empName, empRole, empEmail, empPhone, empPassword } = req.body;
  try {
    const pool = await connectDB();
    const updates = [];
    const inputs = {};

    if (empName) {
      updates.push('Emp_Name = @Emp_Name');
      inputs['Emp_Name'] = sql.VarChar;
    }
    if (empRole) {
      updates.push('Emp_Role = @Emp_Role');
      inputs['Emp_Role'] = sql.VarChar;
    }
    if (empEmail) {
      updates.push('Emp_Email = @Emp_Email');
      inputs['Emp_Email'] = sql.VarChar;
    }
    if (empPhone) {
      updates.push('Emp_Phone = @Emp_Phone');
      inputs['Emp_Phone'] = sql.VarChar;
    }
    if (empPassword) {
      const hashedPassword = await bcrypt.hash(empPassword, saltRounds);
      updates.push('Emp_Password = @Emp_Password');
      inputs['Emp_Password'] = sql.VarChar;
      req.body.empPassword = hashedPassword;
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    const query = `UPDATE Employees SET ${updates.join(', ')} WHERE Emp_ID = @Emp_ID`;
    const request = pool.request().input('Emp_ID', sql.Int, id);
    for (const [key, type] of Object.entries(inputs)) {
      request.input(key, type, req.body[key.toLowerCase().replace('emp_', '')]);
    }

    await request.query(query);
    res.json({ message: 'Employee updated successfully' });
  } catch (err) {
    handleError(res, err);
  }
});

app.delete('/api/employees/:id', authenticate, restrictToAdmin, async (req, res) => {
  const { id } = req.params;
  try {
    const pool = await connectDB();
    const result = await pool.request()
      .input('Emp_ID', sql.Int, id)
      .query('DELETE FROM Employees WHERE Emp_ID = @Emp_ID');
    
    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({ error: 'Employee not found' });
    }
    res.json({ message: 'Employee deleted successfully' });
  } catch (err) {
    handleError(res, err);
  }
});

app.get('/api/users/:userId/orders', async (req, res) => {
  const { userId } = req.params;

  // Validate userId
  const parsedUserId = parseInt(userId, 10);
  if (isNaN(parsedUserId)) {
    return res.status(400).json({
      error: 'Invalid userId',
      details: 'userId must be a valid number'
    });
  }

  try {
    const pool = await connectDB();
    
    // Query to get order history with details
    const orderResult = await pool.request()
      .input('userId', sql.Int, parsedUserId)
      .query(`
        SELECT 
          s.S_ID AS OrderID, 
          s.S_Date AS OrderDate, 
          s.Tot_Amt AS TotalAmount,
          s.Payment_Method, 
          s.Payment_Status, 
          d.Delivery_Status,
          d.Delivery_Date, 
          d.Delivery_Time_Slot
        FROM Sales s
        LEFT JOIN Delivery d ON s.S_ID = d.S_ID
        WHERE s.C_ID = @userId
        ORDER BY s.S_Date DESC
      `);
    
    // For each order, get order items
    const orders = await Promise.all(orderResult.recordset.map(async (order) => {
      const medicineItems = await pool.request()
        .input('orderId', sql.Int, order.OrderID)
        .query(`
          SELECT 
            si.Sale_Item_ID, 
            m.Med_Name, 
            si.Sale_Qty AS Quantity, 
            si.Unit_Price, 
            si.Tot_Price AS TotalPrice,
            'Medicine' AS ItemType,
            m.Image_URL
          FROM SALES_ITEMS si
          JOIN MEDS1 m ON si.Med_ID = m.Med_ID
          WHERE si.Sale_ID = @orderId AND si.Med_ID IS NOT NULL
        `);
      
      const deviceItems = await pool.request()
        .input('orderId', sql.Int, order.OrderID)
        .query(`
          SELECT 
            si.Sale_Item_ID, 
            d.Device_Name AS Med_Name, 
            si.Sale_Qty AS Quantity, 
            si.Unit_Price, 
            si.Tot_Price AS TotalPrice,
            'Device' AS ItemType,
            d.Image_URL
          FROM SALES_ITEMS si
          JOIN Devices d ON si.Device_ID = d.Device_ID
          WHERE si.Sale_ID = @orderId AND si.Device_ID IS NOT NULL
        `);
        
      const productItems = await pool.request()
        .input('orderId', sql.Int, order.OrderID)
        .query(`
          SELECT 
            si.Sale_Item_ID, 
            wp.Product_Name AS Med_Name, 
            si.Sale_Qty AS Quantity, 
            si.Unit_Price, 
            si.Tot_Price AS TotalPrice,
            'WellbeingProduct' AS ItemType,
            wp.Image_URL
          FROM SALES_ITEMS si
          JOIN WellBeingProducts wp ON si.Product_ID = wp.Product_ID
          WHERE si.Sale_ID = @orderId AND si.Product_ID IS NOT NULL
        `);
      
      const items = [
        ...medicineItems.recordset,
        ...deviceItems.recordset,
        ...productItems.recordset
      ];
      
      const totalQuantity = items.reduce((sum, item) => sum + item.Quantity, 0);
      
      const formattedDate = new Date(order.OrderDate).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
      
      return {
        ...order,
        OrderDate: formattedDate,
        Items: items,
        TotalItems: items.length,
        TotalQuantity: totalQuantity
      };
    }));
    
    res.json(orders);
  } catch (err) {
    console.error('Error fetching orders:', err);
    res.status(500).json({
      error: 'Internal server error',
      details: err.message
    });
  }
});

// Get Single Order Details
app.get('/api/orders/:orderId', async (req, res) => {
  const { orderId } = req.params;
  
  try {
    const pool = await connectDB();
    
    // Get order details
    const orderResult = await pool.request()
      .input('orderId', sql.Int, orderId)
      .query(`
        SELECT 
          s.S_ID AS OrderID, 
          s.S_Date AS OrderDate, 
          s.Tot_Amt AS TotalAmount,
          s.Payment_Method, 
          s.Payment_Status, 
          d.Delivery_Status,
          d.Delivery_Date, 
          d.Delivery_Time_Slot,
          c.C_FNAME + ' ' + c.C_LNAME AS CustomerName,
          da.Address_Line + ', ' + da.City + ' ' + ISNULL(da.Postal_Code, '') AS DeliveryAddress
        FROM Sales s
        LEFT JOIN Delivery d ON s.S_ID = d.S_ID
        LEFT JOIN customer1 c ON s.C_ID = c.C_ID
        LEFT JOIN Delivery_Addresses da ON d.Delivery_Address_ID = da.Address_ID
        WHERE s.S_ID = @orderId
      `);
    
    if (orderResult.recordset.length === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }
    
    const order = orderResult.recordset[0];
    
    // Get all items (medicines, devices, wellbeing products)
    const medicineItems = await pool.request()
      .input('orderId', sql.Int, orderId)
      .query(`
        SELECT 
          si.Sale_Item_ID, 
          m.Med_Name, 
          si.Sale_Qty AS Quantity, 
          si.Unit_Price, 
          si.Tot_Price AS TotalPrice,
          'Medicine' AS ItemType,
          m.Image_URL
        FROM SALES_ITEMS si
        JOIN MEDS1 m ON si.Med_ID = m.Med_ID
        WHERE si.Sale_ID = @orderId AND si.Med_ID IS NOT NULL
      `);
    
    const deviceItems = await pool.request()
      .input('orderId', sql.Int, orderId)
      .query(`
        SELECT 
          si.Sale_Item_ID, 
          d.Device_Name AS Med_Name, 
          si.Sale_Qty AS Quantity, 
          si.Unit_Price, 
          si.Tot_Price AS TotalPrice,
          'Device' AS ItemType,
          d.Image_URL
        FROM SALES_ITEMS si
        JOIN Devices d ON si.Device_ID = d.Device_ID
        WHERE si.Sale_ID = @orderId AND si.Device_ID IS NOT NULL
      `);
      
    const productItems = await pool.request()
      .input('orderId', sql.Int, orderId)
      .query(`
        SELECT 
          si.Sale_Item_ID, 
          wp.Product_Name AS Med_Name, 
          si.Sale_Qty AS Quantity, 
          si.Unit_Price, 
          si.Tot_Price AS TotalPrice,
          'WellbeingProduct' AS ItemType,
          wp.Image_URL
        FROM SALES_ITEMS si
        JOIN WellBeingProducts wp ON si.Product_ID = wp.Product_ID
        WHERE si.Sale_ID = @orderId AND si.Product_ID IS NOT NULL
      `);
    
    // Combine all items
    const items = [
      ...medicineItems.recordset,
      ...deviceItems.recordset,
      ...productItems.recordset
    ];
    
    // Format date for better readability
    order.OrderDate = new Date(order.OrderDate).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
    
    // Add items to order response
    res.json({
      ...order,
      Items: items,
      TotalItems: items.length,
      TotalQuantity: items.reduce((sum, item) => sum + item.Quantity, 0)
    });
  } catch (err) {
    handleError(res, err);
  }
});



// Start Server
app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});