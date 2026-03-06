/**
 * Seed script — populates the database with comprehensive dummy data.
 * Run: node server/scripts/seedData.js
 * Safe to re-run: clears existing data before inserting.
 */
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';

dotenv.config({ path: resolve(dirname(fileURLToPath(import.meta.url)), '../.env') });

await mongoose.connect(process.env.MONGO_URI);
console.log('Connected to MongoDB');

const { default: Module }               = await import('../src/models/Module.js');
const { default: TestScript }           = await import('../src/models/TestScript.js');
const { default: Customer }             = await import('../src/models/Customer.js');
const { default: CustomerScriptConfig } = await import('../src/models/CustomerScriptConfig.js');
const { default: User }                 = await import('../src/models/User.js');
const { default: TestRun }              = await import('../src/models/TestRun.js');

// ─── Clear existing non-admin data ───────────────────────────────────────────
await Module.deleteMany({});
await TestScript.deleteMany({});
await Customer.deleteMany({});
await CustomerScriptConfig.deleteMany({});
await User.deleteMany({ role: 'stakeholder' });
await TestRun.deleteMany({});
console.log('Cleared existing seed data');

// ─── MODULES ─────────────────────────────────────────────────────────────────
const [
  modAuth,
  modCheckout,
  modInventory,
  modCRM,
  modReporting,
  modOnboarding,
] = await Module.insertMany([
  { name: 'Authentication & Login',  description: 'User login, logout, password reset, MFA flows.',       icon: 'Box',       category: 'Security'    },
  { name: 'Checkout & Payments',     description: 'Cart, payment gateway, order confirmation flows.',      icon: 'Box',       category: 'Commerce'    },
  { name: 'Inventory Management',    description: 'Product listing, stock updates, and warehouse sync.',   icon: 'Box',       category: 'Operations'  },
  { name: 'CRM & Customer Records',  description: 'Customer search, profile edit, activity history.',      icon: 'Box',       category: 'CRM'         },
  { name: 'Reporting & Analytics',   description: 'Dashboard KPIs, date-range filters, export to CSV.',   icon: 'FileCode2', category: 'Analytics'   },
  { name: 'User Onboarding',         description: 'New account setup wizard, email verification.',        icon: 'Box',       category: 'Onboarding'  },
]);
console.log('Modules created');

// ─── TEST SCRIPTS ─────────────────────────────────────────────────────────────
const scripts = await TestScript.insertMany([

  // ── Auth module ──────────────────────────────────────────────────────────
  {
    title: 'Standard Login Flow',
    description: 'Verifies a registered user can log in with valid credentials and is redirected to the dashboard.',
    moduleId: modAuth._id,
    status: 'approved',
    version: '2.1.0',
    tags: ['smoke', 'login', 'regression'],
    scriptText: `1. Navigate to {{baseUrl}}/login
2. Verify login page header displays "Login"
3. Enter username {{username}} in email field (#email)
4. Enter password {{password}} in password field (input[type="password"])
5. Click the Sign In button (button[type="submit"])
6. Verify redirect to dashboard at {{baseUrl}}{{dashboardPath}}
7. Confirm user greeting displays {{username}} (.user-greeting)`,
    variables: [
      { key: 'baseUrl',   label: 'Base URL',        defaultValue: 'https://app.example.com', description: 'Root URL of the application', required: true },
      { key: 'username',  label: 'Test Username',   defaultValue: 'testuser@example.com',    description: 'Whitelisted test account email', required: true },
      { key: 'password',  label: 'Test Password',   defaultValue: 'P@ssword123',             description: 'Password for the test account', required: true },
      { key: 'dashboardPath', label: 'Dashboard Path', defaultValue: '/dashboard',           description: 'URL path after successful login', required: false },
    ],
  },

  {
    title: 'Failed Login — Invalid Credentials',
    description: 'Ensures an error message is displayed when wrong credentials are entered.',
    moduleId: modAuth._id,
    status: 'approved',
    version: '1.3.0',
    tags: ['negative', 'login'],
    scriptText: `1. Navigate to {{baseUrl}}/login
2. Enter invalid email "bad@user.com" (input[name="email"])
3. Enter wrong password "wrongpass" (input[type="password"])
4. Click Sign In button (button[type="submit"])
5. Verify error message appears (.error-message or [role="alert"])
6. Assert error contains text "Invalid credentials"`,
    variables: [
      { key: 'baseUrl',  label: 'Base URL',   defaultValue: 'https://app.example.com', required: true },
    ],
  },

  {
    title: 'Password Reset Flow',
    description: 'Tests the forgot-password → email link → reset page flow end-to-end.',
    moduleId: modAuth._id,
    status: 'approved',
    version: '1.0.0',
    tags: ['regression', 'password'],
    scriptText: `1. Navigate to {{baseUrl}}/login
2. Click "Forgot Password" link (a[href*="forgot"])
3. Enter registered email {{resetEmail}} (input[name="email"])
4. Click submit button (button[type="submit"])
5. Verify confirmation message displays (.confirmation-message)
6. Assert message contains "email sent"`,
    variables: [
      { key: 'baseUrl',    label: 'Base URL',         defaultValue: 'https://app.example.com', required: true },
      { key: 'resetEmail', label: 'Reset Email',      defaultValue: 'testuser@example.com',   required: true },
    ],
  },

  {
    title: 'Session Timeout & Auto-Logout',
    description: 'Confirms the user is logged out after session expiry and redirected to login.',
    moduleId: modAuth._id,
    status: 'draft',
    version: '0.1.0',
    tags: ['security', 'session'],
    scriptText: `1. Navigate to {{baseUrl}}/dashboard
2. Wait for 1 hour (session timeout period) — 3600000 milliseconds
3. Click or interact with page body to trigger activity check
4. Verify redirect to {{baseUrl}}/login
5. Confirm session has expired and user is logged out`,
    variables: [
      { key: 'baseUrl', label: 'Base URL', defaultValue: 'https://app.example.com', required: true },
    ],
  },

  // ── Checkout module ───────────────────────────────────────────────────────
  {
    title: 'Add to Cart & Proceed to Checkout',
    description: 'Verifies a product can be added to the cart and the checkout page loads correctly.',
    moduleId: modCheckout._id,
    status: 'approved',
    version: '3.0.1',
    tags: ['smoke', 'checkout', 'cart'],
    scriptText: `1. Navigate to product page {{baseUrl}}/products/{{productSku}}
2. Verify product "{{productName}}" is displayed (.product-title)
3. Click "Add to Cart" button (#add-to-cart)
4. Verify cart count updates to 1 (.cart-count or #cart-badge)
5. Click "Proceed to Checkout" button (.proceed-checkout)
6. Verify redirect to {{baseUrl}}/checkout
7. Confirm checkout page has loaded`,
    variables: [
      { key: 'baseUrl',     label: 'Base URL',      defaultValue: 'https://shop.example.com', required: true },
      { key: 'productSku',  label: 'Product SKU',   defaultValue: 'SKU-001',                  required: true, description: 'SKU of the product to add to cart' },
      { key: 'productName', label: 'Product Name',  defaultValue: 'Test Widget',              required: false },
    ],
  },

  {
    title: 'Complete Payment — Credit Card',
    description: 'End-to-end test of the payment flow using a test credit card number.',
    moduleId: modCheckout._id,
    status: 'approved',
    version: '2.2.0',
    tags: ['regression', 'payment', 'critical'],
    scriptText: `1. Navigate to checkout page {{baseUrl}}/checkout
2. Enter billing name "{{billingName}}" (#billing-name)
3. Enter credit card number "{{cardNumber}}" (#card-number)
4. Enter card expiry "{{cardExpiry}}" (#card-expiry)
5. Enter card CVC "{{cardCvc}}" (#card-cvc)
6. Click "Pay Now" or "Place Order" button
7. Verify order confirmation message displays
8. Confirm order ID is visible on confirmation page (.order-id)`,
    variables: [
      { key: 'baseUrl',       label: 'Base URL',          defaultValue: 'https://shop.example.com', required: true },
      { key: 'cardNumber',    label: 'Test Card Number',  defaultValue: '4242 4242 4242 4242',      required: true },
      { key: 'cardExpiry',    label: 'Card Expiry',       defaultValue: '12/27',                    required: true },
      { key: 'cardCvc',       label: 'Card CVC',          defaultValue: '123',                      required: true },
      { key: 'billingName',   label: 'Billing Name',      defaultValue: 'Test Customer',            required: true },
      { key: 'confirmationSelector', label: 'Order Confirmation Selector', defaultValue: '.order-confirmed', required: false },
    ],
  },

  {
    title: 'Apply Discount Coupon',
    description: 'Tests that a valid coupon code reduces the order total correctly.',
    moduleId: modCheckout._id,
    status: 'approved',
    version: '1.1.0',
    tags: ['discount', 'coupon'],
    scriptText: `1. Navigate to cart page {{baseUrl}}/cart
2. Enter coupon code "{{couponCode}}" in coupon input field
3. Click "Apply Coupon" button
4. Verify discount line appears (.discount-line or .coupon-applied)
5. Confirm discount reflects "{{expectedDiscount}}" in order summary`,
    variables: [
      { key: 'baseUrl',      label: 'Base URL',       defaultValue: 'https://shop.example.com', required: true },
      { key: 'couponCode',   label: 'Coupon Code',    defaultValue: 'SAVE10',                   required: true },
      { key: 'expectedDiscount', label: 'Expected Discount Text', defaultValue: '10% off',      required: false },
    ],
  },

  // ── Inventory module ──────────────────────────────────────────────────────
  {
    title: 'Create New Product Listing',
    description: 'Admin creates a new product with name, SKU, price and stock count.',
    moduleId: modInventory._id,
    status: 'approved',
    version: '1.5.0',
    tags: ['admin', 'product', 'smoke'],
    scriptText: `1. Navigate to admin panel product creation {{adminUrl}}/products/new
2. Enter product name "{{productName}}" (#product-name)
3. Enter SKU "{{productSku}}" (#sku)
4. Enter price "{{price}}" (#price)
5. Enter stock quantity "{{stockQty}}" (#stock-quantity)
6. Click Save Product button
7. Verify success notification displays
8. Confirm product name "{{productName}}" appears on detail page`,
    variables: [
      { key: 'adminUrl',    label: 'Admin Panel URL',  defaultValue: 'https://admin.example.com', required: true },
      { key: 'productName', label: 'Product Name',     defaultValue: 'New Test Product',          required: true },
      { key: 'productSku',  label: 'SKU',              defaultValue: 'TST-999',                   required: true },
      { key: 'price',       label: 'Price (USD)',       defaultValue: '49.99',                     required: true },
      { key: 'stockQty',    label: 'Stock Quantity',    defaultValue: '100',                       required: true },
    ],
  },

  {
    title: 'Update Stock Level',
    description: 'Verifies that changing the stock count on an existing product persists correctly.',
    moduleId: modInventory._id,
    status: 'approved',
    version: '1.0.0',
    tags: ['stock', 'regression'],
    scriptText: `1. Navigate to admin products page: {{adminUrl}}/products?sku={{productSku}}
2. Find and click Edit button on the first product result
3. Update stock quantity field to "{{newQty}}"
4. Click Save Product button
5. Verify stock quantity displays "{{newQty}}" after save`,
    variables: [
      { key: 'adminUrl',   label: 'Admin Panel URL', defaultValue: 'https://admin.example.com', required: true },
      { key: 'productSku', label: 'Product SKU',     defaultValue: 'SKU-001',                   required: true },
      { key: 'newQty',     label: 'New Stock Quantity', defaultValue: '250',                    required: true },
    ],
  },

  {
    title: 'Low Stock Alert Notification',
    description: 'Sets stock below the threshold and confirms a low-stock alert appears.',
    moduleId: modInventory._id,
    status: 'draft',
    version: '0.2.0',
    tags: ['alerts', 'notifications'],
    scriptText: `1. Navigate to admin products page: {{adminUrl}}/products?sku={{productSku}}
2. Find and click Edit button on the first result
3. Update stock quantity to "{{lowStockQty}}"
4. Click Save Product button
5. Navigate to admin dashboard {{adminUrl}}/dashboard
6. Verify low stock alert is visible on dashboard (.low-stock-alert)`,
    variables: [
      { key: 'adminUrl',      label: 'Admin URL',       defaultValue: 'https://admin.example.com', required: true },
      { key: 'productSku',    label: 'Product SKU',     defaultValue: 'SKU-001', required: true },
      { key: 'lowStockQty',   label: 'Low Stock Qty',   defaultValue: '2',       required: true },
    ],
  },

  // ── CRM module ────────────────────────────────────────────────────────────
  {
    title: 'Search Customer by Name',
    description: 'Tests the CRM customer search functionality returns the correct record.',
    moduleId: modCRM._id,
    status: 'approved',
    version: '1.2.0',
    tags: ['crm', 'search', 'smoke'],
    scriptText: `1. Navigate to customers list {{crmUrl}}/customers
2. Enter "{{searchQuery}}" in search field (#customer-search)
3. Click Search or press Enter
4. Verify first result matches customer name "{{searchQuery}}"
5. Click on first customer record to open profile
6. Verify contact email displays "{{expectedEmail}}" (.contact-email)`,
    variables: [
      { key: 'crmUrl',        label: 'CRM URL',          defaultValue: 'https://crm.example.com', required: true },
      { key: 'searchQuery',   label: 'Customer Name',    defaultValue: 'Acme Corp',               required: true },
      { key: 'expectedEmail', label: 'Expected Email',   defaultValue: 'contact@acme.com',        required: false },
    ],
  },

  {
    title: 'Create New Customer Record',
    description: 'Adds a new customer contact through the CRM create form.',
    moduleId: modCRM._id,
    status: 'approved',
    version: '1.0.0',
    tags: ['crm', 'create'],
    scriptText: `1. Navigate to new customer form {{crmUrl}}/customers/new
2. Enter first name "{{firstName}}" (#first-name)
3. Enter last name "{{lastName}}" (#last-name)
4. Enter email "{{email}}" (#email)
5. Enter phone "{{phone}}" (#phone) if provided
6. Enter company "{{company}}" (#company) if provided
7. Click Save button
8. Verify success message displays and new customer is created`,
    variables: [
      { key: 'crmUrl',      label: 'CRM URL',         defaultValue: 'https://crm.example.com', required: true },
      { key: 'firstName',   label: 'First Name',      defaultValue: 'John',                    required: true },
      { key: 'lastName',    label: 'Last Name',        defaultValue: 'Doe',                     required: true },
      { key: 'email',       label: 'Email',            defaultValue: 'john.doe@newco.com',      required: true },
      { key: 'phone',       label: 'Phone',            defaultValue: '+1 555 000 0000',         required: false },
      { key: 'company',     label: 'Company',          defaultValue: 'New Co Ltd',              required: false },
    ],
  },

  // ── Reporting module ──────────────────────────────────────────────────────
  {
    title: 'Sales Dashboard — Date Range Filter',
    description: 'Applies a custom date range to the sales report and verifies the chart updates.',
    moduleId: modReporting._id,
    status: 'approved',
    version: '2.0.0',
    tags: ['analytics', 'dashboard', 'smoke'],
    scriptText: `1. Navigate to sales report page {{appUrl}}/reports/sales
2. Click or open the date range picker
3. Enter start date "{{dateFrom}}" (input[name="dateFrom"])
4. Enter end date "{{dateTo}}" (input[name="dateTo"])
5. Click "Apply Filter" button
6. Verify sales chart is visible and refreshed (.chart-container)
7. Confirm date label displays the selected range`,
    variables: [
      { key: 'appUrl',     label: 'App URL',       defaultValue: 'https://app.example.com', required: true },
      { key: 'dateFrom',   label: 'Date From',     defaultValue: '2025-01-01',              required: true },
      { key: 'dateTo',     label: 'Date To',       defaultValue: '2025-12-31',              required: true },
    ],
  },

  {
    title: 'Export Report to CSV',
    description: 'Tests that clicking Export initiates a CSV file download.',
    moduleId: modReporting._id,
    status: 'approved',
    version: '1.0.0',
    tags: ['export', 'csv'],
    scriptText: `1. Navigate to reports page {{appUrl}}/reports
2. Click "Export to CSV" button (#export-csv)
3. Verify download confirmation message appears
4. Confirm CSV file has been downloaded`,
    variables: [
      { key: 'appUrl', label: 'App URL', defaultValue: 'https://app.example.com', required: true },
    ],
  },

  // ── Onboarding module ─────────────────────────────────────────────────────
  {
    title: 'New User Registration & Email Verification',
    description: 'Completes the sign-up form, submits, and verifies the confirmation email prompt.',
    moduleId: modOnboarding._id,
    status: 'approved',
    version: '1.4.0',
    tags: ['onboarding', 'registration', 'smoke'],
    scriptText: `1. Navigate to sign-up page {{appUrl}}/signup
2. Enter full name "{{newName}}" (#full-name)
3. Enter email "{{newEmail}}" (#email)
4. Enter password "{{newPass}}" (#password)
5. Confirm password "{{newPass}}" (#confirm-password)
6. Click Submit button (button[type="submit"])
7. Verify email verification notice displays
8. Confirm user is prompted to verify their email`,
    variables: [
      { key: 'appUrl',    label: 'App URL',          defaultValue: 'https://app.example.com', required: true },
      { key: 'newEmail',  label: 'New User Email',   defaultValue: 'newuser@testco.com',      required: true },
      { key: 'newName',   label: 'Full Name',        defaultValue: 'New User',                required: true },
      { key: 'newPass',   label: 'Password',         defaultValue: 'Welcome@2025',            required: true },
    ],
  },

  {
    title: 'Onboarding Wizard — Profile Setup',
    description: 'Step-through of the post-registration onboarding wizard to set up user profile.',
    moduleId: modOnboarding._id,
    status: 'approved',
    version: '1.0.0',
    tags: ['onboarding', 'wizard'],
    scriptText: `1. Navigate to onboarding step 1 {{appUrl}}/onboarding/step-1
2. Enter job title "{{jobTitle}}" (#job-title)
3. Enter company name "{{company}}" (#company-name)
4. Click "Next" to proceed to step 2
5. Select timezone "{{timezone}}" (#timezone)
6. Click "Next" to proceed to step 3
7. Click "Finish" button to complete onboarding
8. Verify redirect to dashboard {{appUrl}}/dashboard`,
    variables: [
      { key: 'appUrl',    label: 'App URL',       defaultValue: 'https://app.example.com', required: true },
      { key: 'jobTitle',  label: 'Job Title',     defaultValue: 'QA Engineer',             required: false },
      { key: 'company',   label: 'Company Name',  defaultValue: 'Acme Corp',               required: false },
      { key: 'timezone',  label: 'Timezone',      defaultValue: 'UTC-5 (Eastern)',         required: false },
    ],
  },
]);
console.log(`Test scripts created: ${scripts.length}`);

// ─── CUSTOMERS ───────────────────────────────────────────────────────────────
const [
  custAcme,
  custGlobalRetail,
  custHealthFirst,
  custTechStartup,
  custFinancePro,
] = await Customer.insertMany([
  { name: 'Acme Corporation',       description: 'Large enterprise retail client. Uses full suite.',   contactEmail: 'it@acme.com',           industry: 'Retail',      isActive: true },
  { name: 'Global Retail Ltd',      description: 'Mid-size retailer integrating checkout & inventory.', contactEmail: 'support@globalretail.io', industry: 'Retail',      isActive: true },
  { name: 'HealthFirst Clinics',    description: 'Healthcare provider — CRM & onboarding modules.',    contactEmail: 'tech@healthfirst.com',   industry: 'Healthcare',  isActive: true },
  { name: 'TechStartup Inc',        description: 'Early-stage SaaS startup. Auth & reporting focus.',  contactEmail: 'eng@techstartup.io',     industry: 'Technology',  isActive: true },
  { name: 'FinancePro Advisory',    description: 'Financial advisory firm. Compliance-heavy testing.', contactEmail: 'ops@financepro.com',     industry: 'Finance',     isActive: true },
]);
console.log('Customers created');

// ─── USERS (whitelisted stakeholders) ────────────────────────────────────────
const usersData = [
  { name: 'Priya Sharma',    email: 'priya.sharma@trinamix.com',   isActive: true },
  { name: 'Liam O\'Brien',   email: 'liam.obrien@trinamix.com',    isActive: true },
  { name: 'Ananya Patel',    email: 'ananya.patel@trinamix.com',   isActive: true },
  { name: 'Carlos Mendez',   email: 'carlos.mendez@trinamix.com',  isActive: true },
  { name: 'Sophie Dupont',   email: 'sophie.dupont@trinamix.com',  isActive: false },
];
const users = await User.insertMany(
  usersData.map((u) => ({ ...u, role: 'stakeholder' }))
);
console.log('Stakeholder users created');

// ─── CUSTOMER SCRIPT CONFIGS (per-customer variable values) ──────────────────
// Grab script IDs by title lookup
const scriptMap = Object.fromEntries(scripts.map((s) => [s.title, s._id]));

await CustomerScriptConfig.insertMany([
  // Acme — Auth scripts
  {
    customerId: custAcme._id,
    scriptId: scriptMap['Standard Login Flow'],
    variableValues: { baseUrl: 'https://acme.myapp.com', username: 'qa@acme.com', password: 'AcmeTest#2025', dashboardPath: '/home' },
  },
  {
    customerId: custAcme._id,
    scriptId: scriptMap['Failed Login — Invalid Credentials'],
    variableValues: { baseUrl: 'https://acme.myapp.com' },
  },
  {
    customerId: custAcme._id,
    scriptId: scriptMap['Complete Payment — Credit Card'],
    variableValues: { baseUrl: 'https://shop.acme.com', cardNumber: '4242 4242 4242 4242', cardExpiry: '09/27', cardCvc: '999', billingName: 'Acme QA', confirmationSelector: '.order-success' },
  },
  {
    customerId: custAcme._id,
    scriptId: scriptMap['Sales Dashboard — Date Range Filter'],
    variableValues: { appUrl: 'https://acme.myapp.com', dateFrom: '2025-01-01', dateTo: '2025-12-31' },
  },

  // Global Retail — Checkout & Inventory
  {
    customerId: custGlobalRetail._id,
    scriptId: scriptMap['Add to Cart & Proceed to Checkout'],
    variableValues: { baseUrl: 'https://globalretail.shop', productSku: 'GRL-5001', productName: 'Winter Jacket XL' },
  },
  {
    customerId: custGlobalRetail._id,
    scriptId: scriptMap['Complete Payment — Credit Card'],
    variableValues: { baseUrl: 'https://globalretail.shop', cardNumber: '5555 5555 5555 4444', cardExpiry: '03/28', cardCvc: '321', billingName: 'GRL QA Team', confirmationSelector: '#checkout-success' },
  },
  {
    customerId: custGlobalRetail._id,
    scriptId: scriptMap['Apply Discount Coupon'],
    variableValues: { baseUrl: 'https://globalretail.shop', couponCode: 'GRL20OFF', expectedDiscount: '20% off' },
  },
  {
    customerId: custGlobalRetail._id,
    scriptId: scriptMap['Create New Product Listing'],
    variableValues: { adminUrl: 'https://admin.globalretail.shop', productName: 'GRL Seed Product', productSku: 'GRL-SEED-01', price: '19.99', stockQty: '500' },
  },

  // HealthFirst — CRM & Onboarding
  {
    customerId: custHealthFirst._id,
    scriptId: scriptMap['Search Customer by Name'],
    variableValues: { crmUrl: 'https://crm.healthfirst.com', searchQuery: 'Smith Family', expectedEmail: 'smith@patients.com' },
  },
  {
    customerId: custHealthFirst._id,
    scriptId: scriptMap['Create New Customer Record'],
    variableValues: { crmUrl: 'https://crm.healthfirst.com', firstName: 'Jane', lastName: 'Smith', email: 'jane.smith@test.com', phone: '+1 800 555 1212', company: 'Self' },
  },
  {
    customerId: custHealthFirst._id,
    scriptId: scriptMap['New User Registration & Email Verification'],
    variableValues: { appUrl: 'https://portal.healthfirst.com', newEmail: 'drjones@healthfirst.com', newName: 'Dr. Jones', newPass: 'Health@1234' },
  },

  // TechStartup — Auth & Reporting
  {
    customerId: custTechStartup._id,
    scriptId: scriptMap['Standard Login Flow'],
    variableValues: { baseUrl: 'https://app.techstartup.io', username: 'qa-bot@techstartup.io', password: 'TSLogin!99', dashboardPath: '/app/home' },
  },
  {
    customerId: custTechStartup._id,
    scriptId: scriptMap['Password Reset Flow'],
    variableValues: { baseUrl: 'https://app.techstartup.io', resetEmail: 'qa-bot@techstartup.io' },
  },
  {
    customerId: custTechStartup._id,
    scriptId: scriptMap['Export Report to CSV'],
    variableValues: { appUrl: 'https://app.techstartup.io' },
  },

  // FinancePro — Auth & Reporting
  {
    customerId: custFinancePro._id,
    scriptId: scriptMap['Standard Login Flow'],
    variableValues: { baseUrl: 'https://secure.financepro.com', username: 'uat@financepro.com', password: 'Finance$ecure2025', dashboardPath: '/portal' },
  },
  {
    customerId: custFinancePro._id,
    scriptId: scriptMap['Sales Dashboard — Date Range Filter'],
    variableValues: { appUrl: 'https://secure.financepro.com', dateFrom: '2025-04-01', dateTo: '2025-06-30' },
  },
]);
console.log('Customer script configs created');

// ─── TEST RUNS (historical) ───────────────────────────────────────────────────
const adminUser = await User.findOne({ role: 'admin' });
const stakeholder = users[0];

await TestRun.insertMany([
  {
    customerId: custAcme._id,
    scriptIds: [scriptMap['Standard Login Flow'], scriptMap['Failed Login — Invalid Credentials']],
    resolvedSnapshot: {},
    variableValuesSnapshot: {},
    triggeredBy: adminUser?._id,
    status: 'completed',
    executionResponse: { status: 'completed', detail: 'All steps passed.' },
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
  },
  {
    customerId: custGlobalRetail._id,
    scriptIds: [scriptMap['Add to Cart & Proceed to Checkout'], scriptMap['Complete Payment — Credit Card']],
    resolvedSnapshot: {},
    variableValuesSnapshot: {},
    triggeredBy: stakeholder._id,
    status: 'completed',
    executionResponse: { status: 'completed', detail: 'Payment flow validated.' },
    createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000), // 1 day ago
  },
  {
    customerId: custTechStartup._id,
    scriptIds: [scriptMap['Standard Login Flow']],
    resolvedSnapshot: {},
    variableValuesSnapshot: {},
    triggeredBy: users[1]._id,
    status: 'submitted',
    executionResponse: { status: 'submitted', detail: 'Execution stub — no automation engine connected yet.' },
    createdAt: new Date(Date.now() - 3 * 60 * 60 * 1000), // 3 hours ago
  },
  {
    customerId: custHealthFirst._id,
    scriptIds: [scriptMap['Search Customer by Name'], scriptMap['Create New Customer Record']],
    resolvedSnapshot: {},
    variableValuesSnapshot: {},
    triggeredBy: users[2]._id,
    status: 'failed',
    executionResponse: { status: 'failed', detail: 'Step 4 assertion failed: customer not found.' },
    createdAt: new Date(Date.now() - 6 * 60 * 60 * 1000), // 6 hours ago
  },
]);
console.log('Test runs created');

console.log('\n✅ Seed complete!');
console.log(`   Modules:       6`);
console.log(`   Test Scripts:  ${scripts.length}`);
console.log(`   Customers:     5`);
console.log(`   Stakeholders:  ${users.length}`);
console.log(`   Configs:       16`);
console.log(`   Test Runs:     4`);

await mongoose.disconnect();
