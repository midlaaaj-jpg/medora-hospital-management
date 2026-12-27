# Medora — Hospital Management System

**Connecting care. Simplifying healthcare.**

![Python](https://img.shields.io/badge/Python-3776AB?style=flat-square&logo=python&logoColor=white)
![Django](https://img.shields.io/badge/Django-092E20?style=flat-square&logo=django&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=flat-square&logo=vercel&logoColor=white)
![Render](https://img.shields.io/badge/Render-000000?style=flat-square&logo=render&logoColor=white)

## Live Demo

**[Visit Medora](https://medora-murex-two.vercel.app)**

The application is deployed with a React frontend on Vercel,
a Django REST API on Render, and a PostgreSQL database on Neon.

> The backend uses free-tier hosting. The first request may
> take longer when the service is waking up.

## Overview

Medora is a full-stack hospital management system designed
to simplify hospital administration, appointment scheduling,
clinical workflows, patient management, and billing.

The application connects administrators, doctors,
receptionists, and patients through dedicated role-based
portals, providing an integrated hospital management workflow.

Built using Django REST Framework and React, Medora
demonstrates REST API development, authentication,
authorization, relational database design, frontend
integration, and cloud deployment.

## Features

### Admin Portal

- Hospital dashboard and statistics
- Doctor registration and management
- Doctor availability and schedule management
- Patient management
- Department management
- Receptionist account creation and management
- Receptionist activation and deactivation
- Billing management

### Doctor Portal

- Doctor dashboard and appointment statistics
- Assigned appointment management
- Authorized access to patient medical history
- Consultation management
- Diagnosis and treatment plan management
- Prescription management
- Appointment completion

### Receptionist Portal

- Receptionist dashboard
- Patient registration and management
- Appointment booking and rescheduling
- Appointment confirmation and cancellation
- Billing and fee management
- Payment status management
- Printable payment receipts

### Patient Portal

- Personalized patient dashboard
- Browse available doctors
- Department-based doctor filtering
- Appointment booking and cancellation
- Real-time slot availability checks
- Consultation and medical history
- Prescription history
- Billing history and printable receipts
- Profile management
- Password management

## Project Screenshots

The following screenshots demonstrate Medora's interface
across local development and live deployment environments.

### Authentication

| Login | Patient Registration |
|---|---|
| ![Login](screenshots/login.png) | ![Registration](screenshots/register.png) |

### Admin Portal

| Admin Dashboard | Doctor Management |
|---|---|
| ![Admin Dashboard](screenshots/admin-dashboard.png) | ![Doctor Management](screenshots/doctor-management.png) |

#### Receptionist Management

![Receptionist Management](screenshots/receptionist-management.png)

### Doctor Portal

| Doctor Dashboard | Consultations |
|---|---|
| ![Doctor Dashboard](screenshots/doctor-dashboard.png) | ![Consultations](screenshots/consultation.png) |

### Patient Portal

| Patient Dashboard | Appointment Booking |
|---|---|
| ![Patient Dashboard](screenshots/patient-dashboard.png) | ![Appointment Booking](screenshots/appointment-booking.png) |

| Medical Records | Patient Bills |
|---|---|
| ![Medical Records](screenshots/medical-records.png) | ![Patient Bills](screenshots/patient-bills.png) |

### Dark Mode

![Dark Mode](screenshots/dark-mode.png)

### Mobile Responsiveness

![Mobile View](screenshots/mobile-view.png)

## Technology Stack

| Category | Technologies |
|----------|-------------|
| Frontend | React, Vite, Tailwind CSS |
| Routing | React Router |
| State Management | React Context API, React Hooks |
| API Integration | Axios |
| Icons | Lucide React |
| Backend | Python, Django, Django REST Framework |
| Authentication | DRF Token Authentication |
| Authorization | Role-based and object-level permissions |
| Development Database | SQLite |
| Production Database | PostgreSQL |
| Application Server | Gunicorn |
| Static Files | WhiteNoise |
| Frontend Hosting | Vercel |
| Backend Hosting | Render |
| Database Hosting | Neon |
| Version Control | Git and GitHub |
| API Testing | Postman |

## System Architecture

```mermaid
flowchart TD
    U[Users] --> F[React Frontend - Vercel]
    F -->|HTTPS REST API| B[Django REST Framework - Render]
    B --> A[Token Authentication]
    A --> P[Role-Based Permissions]
    P --> L[Application Business Logic]
    L --> O[Django ORM]
    O --> D[(PostgreSQL - Neon)]
    D --> O
```

The frontend communicates with the backend through REST APIs.
The backend validates authentication, permissions, and business
rules before accessing the database through Django ORM.

## Hospital Workflow

```mermaid
flowchart TD
    A[Admin configures departments and staff]
    A --> B[Patient registration]
    B --> C[Appointment booking]
    C --> D[Receptionist confirms appointment]
    D --> E[Doctor consultation]
    E --> F[Prescription if required]
    F --> G[Appointment completion]
    G --> H[Bill generation]
    H --> I[Payment status updated]
    I --> J[Printable receipt]
    G --> K[Patient medical records]
```

## Database Design

The database uses Django's custom user model and relational
models to represent hospital operations.

```mermaid
erDiagram
    USER ||--o| DOCTOR_PROFILE : has
    USER ||--o| PATIENT_PROFILE : has
    DEPARTMENT ||--o{ DOCTOR_PROFILE : contains
    DOCTOR_PROFILE ||--o{ DOCTOR_AVAILABILITY : defines
    DOCTOR_PROFILE ||--o{ APPOINTMENT : attends
    PATIENT_PROFILE ||--o{ APPOINTMENT : books
    USER ||--o{ APPOINTMENT : booked_by
    APPOINTMENT ||--o| CONSULTATION : has
    CONSULTATION ||--o| PRESCRIPTION : has
    PRESCRIPTION ||--o{ PRESCRIPTION_ITEM : contains
    APPOINTMENT ||--o| BILL : generates
    USER ||--o{ BILL : created_by
```

Administrators and receptionists are represented through
the custom user model and its role field.

The diagram represents the main application relationships.

## Key Technical Features

- Custom Django user model
- Four distinct user roles
- Token-based authentication
- Role-protected frontend routes
- Backend role-based authorization
- Object-level data access restrictions
- Patient-specific data isolation
- Dynamic appointment slot generation
- Appointment conflict prevention
- Database transactions and constraints
- Appointment status transition validation
- Password validation and secure password hashing
- Receptionist account activation and deactivation
- Authentication token revocation
- Search, filtering, and pagination
- Responsive layouts
- Light and dark mode
- Route-based lazy loading and code splitting
- Environment-based application configuration
- PostgreSQL production database

## Project Structure

```text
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
│   │   ├── api/
│   │   ├── components/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── routes/
│   │   └── utils/
│   └── package.json
├── .gitignore
└── README.md
```

## Local Installation

### Prerequisites

- Python compatible with the backend requirements
- Node.js and npm compatible with the frontend dependencies
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/midlaaaj-jpg/medora-hospital-management.git
cd medora-hospital-management
```

### 2. Backend Setup

```bash
cd backend
python3 -m venv env
source env/bin/activate
pip install -r requirements.txt
```

Generate a Django secret key:

```bash
python -c "from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())"
```

Create a `.env` file inside the backend directory:

```env
DJANGO_SECRET_KEY=your-generated-secret-key
DJANGO_DEBUG=True
DJANGO_ALLOWED_HOSTS=localhost,127.0.0.1
CORS_ALLOWED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
```

SQLite is used for local development when DATABASE_URL
is not configured and debug mode is enabled.

Run database migrations:

```bash
python manage.py migrate
```

Create an administrator:

```bash
python manage.py createsuperuser
```

Assign the administrator application role:

```bash
python manage.py shell
```

```python
from accounts.models import User

user = User.objects.get(username="your-admin-username")
user.role = "admin"
user.save(update_fields=["role"])
exit()
```

Start the backend:

```bash
python manage.py runserver
```

Backend URL: http://127.0.0.1:8000/

### 3. Frontend Setup

Open a new terminal from the repository root:

```bash
cd frontend
npm install
```

Create a `.env` file inside the frontend directory:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000/api/
```

Start the frontend:

```bash
npm run dev
```

Frontend URL: http://localhost:5173/

## Environment Variables

### Backend

| Variable | Purpose |
|----------|---------|
| DJANGO_SECRET_KEY | Django application secret |
| DJANGO_DEBUG | Enables or disables debug mode |
| DJANGO_ALLOWED_HOSTS | Allowed backend hostnames |
| DATABASE_URL | Production PostgreSQL connection |
| CORS_ALLOWED_ORIGINS | Allowed frontend origins |
| CSRF_TRUSTED_ORIGINS | Trusted origins for CSRF protection |

### Frontend

| Variable | Purpose |
|----------|---------|
| VITE_API_BASE_URL | Backend REST API base URL |

Never commit actual environment files, database credentials,
secret keys, or authentication tokens to version control.

## API Overview

### Authentication

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/accounts/register/ | Patient registration |
| POST | /api/accounts/login/ | User login |
| GET | /api/accounts/me/ | Authenticated user |
| POST | /api/accounts/logout/ | User logout |

Authenticated API requests use the following header:

```text
Authorization: Token YOUR_TOKEN
```

### Receptionist Management

Administrator access only.

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/accounts/receptionists/ | List receptionists |
| POST | /api/accounts/receptionists/ | Create receptionist |
| GET | /api/accounts/receptionists/{id}/ | View receptionist |
| PATCH | /api/accounts/receptionists/{id}/ | Update receptionist |
| DELETE | /api/accounts/receptionists/{id}/ | Soft deactivate account |
| PATCH | /api/accounts/receptionists/{id}/status/ | Activate or deactivate |

### Application Modules

| Module | Base Endpoint |
|--------|---------------|
| Departments | /api/departments/ |
| Doctors | /api/doctors/ |
| Patients | /api/patients/ |
| Appointments | /api/appointments/ |
| Consultations | /api/consultations/ |
| Prescriptions | /api/prescriptions/ |
| Billing | /api/billing/ |
| Dashboards | /api/dashboard/ |

## Authentication and Security

Medora implements authentication and authorization at both
frontend and backend levels.

- Django password hashing and password validation
- Token-based API authentication
- Role-specific API permissions
- Object-level access restrictions
- Patient record isolation
- Protected frontend routes
- Backend request validation
- Restricted CORS configuration
- HTTPS production configuration
- Environment-based secret management
- Token revocation during logout
- Token revocation during receptionist deactivation
- Token revocation during patient password changes

Deactivating a receptionist preserves existing operational
records while preventing account login.

## Testing and Quality Assurance

Manual development and deployment testing was performed
using Postman and browser-based workflows.

| Test Category | Reported Result |
|---------------|-----------------|
| API authentication and permission tests | 48/48 passed |
| Mobile responsiveness tests | 10/10 passed |
| Doctor availability tests | 14/14 passed |
| Receptionist management backend tests | 17/17 passed |
| Receptionist management frontend tests | 18/18 passed |
| Receptionist live deployment tests | 10/10 passed |
| Final live hospital workflow tests | 20/20 passed |

Additional development checks:

- Django system checks
- Database migration consistency checks
- Frontend production build
- ESLint verification
- Responsive interface testing
- Dark mode testing

These results represent reported manual development tests,
not automated test coverage or a comprehensive security audit.
Some test categories may overlap.

### Run Development Checks

Backend:

```bash
python manage.py check
python manage.py makemigrations --check --dry-run
```

Frontend:

```bash
npm run lint
npm run build
```

## Deployment

| Service | Platform |
|---------|----------|
| Frontend | Vercel |
| Backend | Render |
| Production Database | Neon PostgreSQL |
| Source Code | GitHub |

### Deployment Architecture

```mermaid
flowchart LR
    G[GitHub Repository] --> V[Vercel Frontend]
    G --> R[Render Backend]
    V -->|HTTPS API| R
    R --> N[(Neon PostgreSQL)]
```

The frontend and backend are configured for GitHub-based
deployment.

Production configuration uses environment variables,
Gunicorn, WhiteNoise, HTTPS, and PostgreSQL.

## Future Improvements

- Automated unit and integration tests
- API rate limiting
- Password recovery and staff password reset workflows
- Appointment notifications
- Advanced reporting and analytics
- Server-side pagination for larger datasets
- Expanded audit logging
- Production security and privacy compliance review

## Project Status

Core development, local functional testing, cloud deployment,
and reported end-to-end live workflow testing are complete.

Medora is currently maintained as an educational and
developer portfolio project.

## Disclaimer

Medora is not certified for real-world clinical use.

Only fictional demonstration data should be used.
Additional security, privacy, regulatory compliance,
accessibility, and reliability reviews are required before
using the application in an actual healthcare environment.

## Developer

**Muhammed Midlaj N**

Aspiring Full Stack Developer

BCom Computer Application

Developed as a full-stack development final project.

- GitHub: https://github.com/midlaaaj-jpg
- Live Project: https://medora-murex-two.vercel.app

---

**Medora — Connecting care. Simplifying healthcare.**
