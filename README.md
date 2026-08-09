# Laptop Configuration & Pricing Management System

## Overview
This full-stack web application provides a streamlined portal for sales executives to manage laptop components and build custom configurations. It eliminates manual calculation errors, duplicate configurations, and tracking difficulties by offering a reactive builder UI. Crucially, the system features **Historical Pricing Preservation**, ensuring that if a supplier updates a component's base price today, previous quotations remain completely unaffected.

## Tech Stack
*   **Frontend:** React.js, React Router, Context API, Bootstrap (Responsive UI)
*   **Backend:** Node.js, Express.js
*   **Database:** SQLite

## Key Features
1.  **Authentication:** Secure JWT-based login mechanism.
2.  **Full Component Management:** A dedicated admin interface to Create, Read, Update, and Delete (CRUD) individual laptop parts (Processors, RAM, Displays, etc.) dynamically.
3.  **Advanced Configuration Builder:** 
    *   Real-time automatic price calculation and cost breakdown.
    *   Save new configurations directly to the database.
    *   **Update Mode:** Edit previously saved configurations to swap out parts while retaining the original configuration profile.
4.  **Historical Pricing Preservation:** 
    *   The database schema explicitly separates current `components` from `config_items`. 
    *   When a configuration is saved, the exact price of the item at that moment is locked into the `config_items` table as `locked_price`. Updates to base component prices in the admin dashboard will not corrupt or alter past configuration totals.
5.  **Search & Filter:** Easily retrieve past configurations via a real-time search interface.

## Installation & Setup
1. Clone the repository to your local machine.
2. Open a terminal and navigate to the `/Backend` directory.
    * Run `npm install` to install dependencies.
    * Run `node server.js` to start the backend and automatically seed the database.
3. Open a second terminal and navigate to the `/Frontend` directory.
    * Run `npm install` to install dependencies.
    * Run `npm start` to launch the React application.
4. Login using the default credentials:
    * **Username:** admin
    * **Password:** password123