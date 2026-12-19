# StockMate – Inventory Management System

StockMate is a full-stack inventory management application built using the MERN stack. It helps businesses manage products, suppliers, stock levels, and inventory movements through a centralized dashboard.

The application provides separate Admin and Staff roles, allowing users to access features according to their permissions. It also includes low-stock monitoring, inventory reports, and CSV export functionality.

**Live Application:** https://stock-mate-rho.vercel.app  
**Backend API:** https://stockmate-backend-nt4u.onrender.com  
**GitHub Repository:** https://github.com/Praveena200512/StockMate

---

## 1. Project Objectives

- Simplify inventory and product management.
- Track stock received, issued, and adjusted.
- Maintain a history of inventory movements.
- Monitor low-stock products.
- Manage suppliers and staff accounts.
- Generate inventory reports and export them as CSV files.

## 2. Features

### Authentication and User Management
- Secure login using JWT authentication.
- Password hashing.
- Role-based access control.
- Admin can create and manage Staff accounts.
- Forgot-password and password-reset functionality.
- Public registration is disabled; Staff accounts are created by Admin.

### Dashboard
- Total number of products.
- Total stock value.
- Low-stock product count.
- Total stock movements.
- Recent inventory activity.
- Stock movement summary.

### Product Management
- Add new products.
- View product details.
- Edit product information.
- Delete products.
- Search and filter products.
- Track product quantities and stock values.
- Associate products with suppliers.

### Stock Movement Management
- Record incoming stock (IN).
- Record outgoing stock (OUT).
- Adjust stock quantities (ADJUST).
- View movement history.
- Prevent outgoing stock operations when sufficient stock is unavailable.

### Supplier Management
- Add suppliers.
- Edit supplier information.
- View supplier details.
- Archive suppliers.
- Associate suppliers with products.

### Reports
- View inventory summaries.
- Monitor low-stock products.
- Review stock received and issued.
- Export inventory reports as CSV files.

### Additional Features
- Form validation.
- Error handling.
- Protected routes.
- Responsive user interface.
- Email-based password reset.

## 3. Technology Stack

| Area | Technologies |
|---|---|
| Frontend | React.js, Vite, JavaScript |
| Styling | CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas, Mongoose |
| Authentication | JWT, bcrypt |
| Validation | Zod |
| Charts | Recharts |
| Icons | Lucide React |
| Email | Nodemailer |
| Testing | Jest |
| Frontend Hosting | Vercel |
| Backend Hosting | Render |
| Version Control | Git and GitHub |

## 4. Application Architecture

StockMate follows a client-server architecture.

```text
StockMate/
│
├── client/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── services/
│   │   └── App.jsx
│   └── package.json
│
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   └── app.js
│   ├── tests/
│   └── package.json
│
└── README.md
```

**Frontend:** React provides the user interface and communicates with the backend through API requests.

**Backend:** Express and Node.js handle authentication, business logic, validation, and API requests.

**Database:** MongoDB stores users, products, suppliers, and stock movement records.

## 5. User Roles

| Feature | Admin | Staff |
|---|---|---|
| Login | Yes | Yes |
| View Dashboard | Yes | Yes |
| View Products | Yes | Yes |
| Manage Products | Yes | As permitted |
| Record Stock Movements | Yes | Yes |
| Manage Suppliers | Yes | As permitted |
| View Reports | Yes | As permitted |
| Manage Staff Accounts | Yes | No |

*Access is controlled by the application's role-based authorization rules.*

## 6. Live Links

- **Frontend:** https://stock-mate-rho.vercel.app
- **Backend:** https://stockmate-backend-nt4u.onrender.com
- **Backend Health Check:** https://stockmate-backend-nt4u.onrender.com/api/health
- **GitHub:** https://github.com/Praveena200512/StockMate

## 7. Demo Login Credentials

For demonstration purposes, StockMate provides role-based access for Admin and Staff users.

- **Admin:** Responsible for managing products, suppliers, stock operations, and Staff accounts.
- **Staff:** Can access permitted inventory features and perform stock operations.

Demo credentials can be shared separately for evaluation purposes.

**Security Note:** Passwords and sensitive environment variables are not included in this public repository. **66 automated tests across 5 test suites** in the development environment.

Major workflows also checked during development include:

- User login and authentication.
- Product creation and updates.
- Supplier management.
- Stock IN, OUT, and ADJUST operations.
- Insufficient-stock validation.
- Dashboard statistics.
- Reports and CSV export.

## 10. Code0 – AI Development Experience

Code0, the VS Code extension, was used as a development assistant during the StockMate project. Its suggestions were reviewed and verified independently before being used.

### Activity 1: Frontend Code Review
- **Code0 assistance:** Reviewed Sidebar, MainLayout, App, and related frontend files.
- **Independent verification:** Checked the existing navigation, routes, and layout behavior.
- **Outcome:** Identified navigation accessibility improvements and missing route handling.

### Activity 2: CSS and UI Review
- **Code0 assistance:** Identified duplicated CSS, fixed dimensions, and unused starter styles.
- **Independent verification:** Reviewed the relevant stylesheets and checked the application layout.
- **Outcome:** Helped identify areas for improving UI consistency and maintainability.

### Activity 3: Dashboard Review
- **Code0 assistance:** Reviewed the Dashboard component and identified missing dashboard components and UI improvements.
- **Independent verification:** Checked dashboard API responses and verified the displayed inventory statistics.
- **Outcome:** Helped improve the dashboard implementation and its connection to backend data.

### Activity 4: Application Routing Review
- **Code0 assistance:** Identified missing 404 route handling and possible navigation issues.
- **Independent verification:** Checked application routes and tested navigation between pages.
- **Outcome:** Provided recommendations for improving routing and user navigation.

**My contribution:** I reviewed the suggestions, understood the relevant code, made and checked implementation changes, and tested the application independently. Code0 was used as a development assistant, not as a replacement for implementation and testing.

## 11. Security and Validation

- Passwords are hashed before storage.
- JWT authentication protects private API routes.
- Role-based authorization restricts access to administrative operations.
- Zod schemas validate incoming data.
- Stock movement validation prevents invalid stock operations.
- Environment variables are used for sensitive configuration.
- `.env` files are excluded from Git version control.

## 12. Known Limitations

- Public user registration is disabled. Admin creates Staff accounts.
- The application currently uses a shared inventory rather than separate organization-specific inventories.
- The backend is hosted on Render, so the first request after an idle period may take longer while the service starts.

## 13. Future Enhancements

- Multi-warehouse inventory management.
- Barcode scanning.
- Advanced analytics and forecasting.
- Automated low-stock notifications.
- Supplier purchase-order management.

## 14. Conclusion

StockMate demonstrates a practical full-stack inventory management solution using the MERN stack. It combines authentication, role-based access, product and supplier management, stock tracking, and reporting in a single application.

The project provided practical experience in frontend development, backend API development, database integration, authentication, validation, testing, deployment, and AI-assisted software development.
