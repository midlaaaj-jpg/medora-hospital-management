# Medora — Hospital Management System

**Connecting care. Simplifying healthcare.**

Medora is a full-stack hospital management system designed
to simplify hospital administration, appointment scheduling,
clinical workflows, patient management and billing.

The application provides dedicated role-based portals for
administrators, doctors, receptionists and patients.

## Features

### Admin Portal
- Hospital dashboard and statistics
- Doctor management
- Doctor availability management
- Patient management
- Department management
- Billing management

### Doctor Portal
- Doctor dashboard
- Assigned appointment management
- Patient medical history
- Consultation management
- Prescription management

### Receptionist Portal
- Receptionist dashboard
- Patient registration and management
- Appointment booking and rescheduling
- Appointment confirmation and cancellation
- Billing and payment status management
- Printable payment receipts

### Patient Portal
- Patient dashboard
- Browse available doctors
- Appointment booking and cancellation
- Consultation history
- Prescription history
- Billing history and printable receipts
- Profile management
- Password management

## Technology Stack

### Frontend
- React
- Vite
- Tailwind CSS
- React Router
- Axios
- Context API
- Lucide React

### Backend
- Python
- Django
- Django REST Framework
- Token Authentication
- Role-based access control

### Database
- SQLite for local development
- PostgreSQL for production

### Deployment Configuration
- Gunicorn
- WhiteNoise
- Render (planned backend hosting)
- Vercel (planned frontend hosting)
- Neon (planned PostgreSQL hosting)

## Architecture

React Frontend
    |
    | REST API / Token Authentication
    |
Django REST Framework
    |
Django ORM
    |
SQLite / PostgreSQL

## Key Technical Features

- Role-based authentication and authorization
- Object-level access restrictions
- Doctor availability and dynamic appointment slots
- Appointment conflict prevention
- Database transactions and constraints
- Patient data isolation
- Responsive user interface
- Light and dark mode
- Route-based code splitting
- Environment-based configuration

## Project Structure

    hospital-management/
    ├── backend/
    │   ├── accounts/
    │   ├── appointments/
    │   ├── billing/
    │   ├── config/
    │   ├── consultations/
    │   ├── dashboard/
    │   ├── departments/
    │   ├── doctors/
    │   ├── patients/
    │   ├── prescriptions/
    │   ├── manage.py
    │   └── requirements.txt
    ├── frontend/
    │   ├── public/
    │   ├── src/
    │   └── package.json
    ├── .gitignore
    └── README.md

## Local Installation

### Backend

    cd backend
    python3 -m venv env
    source env/bin/activate
    pip install -r requirements.txt

Create a `.env` file inside the backend directory:

    DJANGO_SECRET_KEY=your-generated-secret-key
    DJANGO_DEBUG=True
    DJANGO_ALLOWED_HOSTS=localhost,127.0.0.1
    CORS_ALLOWED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173

Generate a unique secret key using Django's
get_random_secret_key utility.

Run database migrations and start the server:

    python manage.py migrate
    python manage.py createsuperuser
    python manage.py runserver

Assign the administrator account the admin application role
before accessing the React admin portal.

Backend URL: http://127.0.0.1:8000/

### Frontend

    cd frontend
    npm install

Create a `.env` file inside the frontend directory:

    VITE_API_BASE_URL=http://127.0.0.1:8000/api/

Start the frontend:

    npm run dev

Frontend URL: http://localhost:5173/

## API Modules

| Module | Endpoint |
|--------|----------|
| Authentication | /api/accounts/ |
| Departments | /api/departments/ |
| Doctors | /api/doctors/ |
| Patients | /api/patients/ |
| Appointments | /api/appointments/ |
| Consultations | /api/consultations/ |
| Prescriptions | /api/prescriptions/ |
| Billing | /api/billing/ |
| Dashboards | /api/dashboard/ |

## Testing and Quality

- Manual API security tests: 48/48 passed
- Mobile responsiveness tests: 10/10 passed
- Doctor availability tests: 14/14 passed
- Frontend lint: zero reported warnings and errors
- Frontend production build verified
- Django system checks passed
- Database migration checks passed

These results represent development-stage testing,
not a comprehensive production security audit.

## Project Status

Core development and local testing are complete.
Cloud deployment is in progress.

## Disclaimer

Medora is an educational and portfolio project.
It is not certified for real-world clinical use.
Only fictional demonstration data should be used.

## Developer

**Muhammed Midlaj N**

Aspiring Full Stack Developer

Built as a full-stack development final project.
