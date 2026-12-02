# Employee Management System --- End-to-End DevOps Project

A full-stack Employee Management application deployed on AWS using
Docker, Kubernetes (K3s), an AWS Application Load Balancer, and Amazon
RDS for MySQL.

> **Project status:** Frontend, backend, ALB routing, and database
> connectivity have been deployed and health/API endpoints verified.
> CI/CD, Terraform-based provisioning, Ansible, GitOps, and monitoring
> are future enhancements, not completed implementations.

## 1. Project Overview

This project demonstrates the deployment of a full-stack application on
AWS. The React frontend communicates with a Flask REST API, which stores
employee records in a private Amazon RDS MySQL database.

The frontend and backend run as separate Kubernetes workloads on K3s
hosted by an Ubuntu EC2 instance. An internet-facing Application Load
Balancer provides one public entry point and routes requests based on
URL paths.

### Objectives

-   Build and deploy a full-stack application.
-   Containerize frontend and backend services with Docker.
-   Run application workloads on Kubernetes.
-   Expose the application through one AWS Application Load Balancer.
-   Connect the backend to a private Amazon RDS MySQL database.
-   Implement and verify employee REST API operations.

## 2. Technology Stack

  Area               Technology
  ------------------ -------------------------------
  Frontend           React, Vite
  Backend            Python, Flask
  API                REST
  Database           Amazon RDS for MySQL
  Cloud              AWS
  Compute            Amazon EC2
  Load balancing     AWS Application Load Balancer
  Containerization   Docker
  Registry           Docker Hub
  Orchestration      Kubernetes (K3s)
  Operating system   Ubuntu Linux

## 3. Architecture

``` text
                         Internet
                            |
                            v
              AWS Application Load Balancer
                       HTTP :80
                            |
                Path-based listener rules
                     /             \
                    /               \
             Default route         /api/*
                  /                  |
                 v                   v
        Frontend Target Group   Backend Target Group
             Port 30080              Port 30500
                 |                       |
                 v                       v
          Kubernetes Frontend     Kubernetes Backend
             Service :80             Service :5000
                 |                       |
                 v                       v
          React frontend            Flask REST API
                                          |
                                          v
                                  Private Amazon RDS
                                      MySQL
```

### Request routing

  Incoming path                         ALB destination
  ------------------------------------- -----------------------
  `/` and paths not matching `/api/*`   Frontend target group
  `/api/*`                              Backend target group

The Flask application supports both the original routes and
`/api`-prefixed aliases. The ALB forwards the `/api` path without path
rewriting.

### Infrastructure components

-   **EC2:** Hosts the K3s Kubernetes cluster.
-   **K3s:** Runs frontend and backend application workloads.
-   **ALB:** Provides the public HTTP entry point and path-based
    routing.
-   **RDS MySQL:** Stores employee records and is kept private.
-   **Docker Hub:** Stores container images used by Kubernetes.

## 4. Application Features

-   View all employees.
-   Retrieve an employee by ID.
-   Create an employee.
-   Update an employee.
-   Delete an employee.
-   Check backend application health.

### Employee data model

  Field          Description
  -------------- ---------------------------------------
  `id`           Auto-incrementing employee identifier
  `first_name`   Employee first name
  `last_name`    Employee last name
  `email`        Unique employee email
  `department`   Employee department
  `job_title`    Employee job title
  `salary`       Employee salary
  `created_at`   Record creation timestamp

## 5. Backend API Endpoints

  Method   Endpoint                Purpose
  -------- ----------------------- ------------------------
  GET      `/api/health`           Check backend health
  GET      `/api/employees`        Retrieve all employees
  GET      `/api/employees/<id>`   Retrieve one employee
  POST     `/api/employees`        Create an employee
  PUT      `/api/employees/<id>`   Update an employee
  DELETE   `/api/employees/<id>`   Delete an employee

The original non-prefixed routes are also retained: `/health`,
`/employees`, and `/employees/<id>`.

### Example health response

``` json
{
  "status": "healthy",
  "application": "employee-backend"
}
```

## 6. Containerization

Docker packages the frontend and backend as separate container images.

Backend image published to Docker Hub:

``` text
hajiqureshi26/employee-backend1:v4
```

Kubernetes pulls the published image to run the backend. The frontend is
also packaged as a separate image.

Docker provides consistent application environments and makes images
portable across environments.

## 7. Kubernetes Deployment

The application runs in the Kubernetes namespace:

``` text
employee-app
```

The cluster is provided by K3s on the EC2 instance.

### Workloads

  Component                Kubernetes resource     Replicas
  ------------------------ --------------------- ----------
  Backend                  Deployment                     2
  Frontend                 Deployment                     2
  MySQL storage workload   Stateful workload              1

### Services

  Service              Type        Port
  -------------------- ----------- ---------
  `frontend-service`   NodePort    `30080`
  `backend-service`    NodePort    `30500`
  `mysql-service`      ClusterIP   `3306`

The backend deployment uses Kubernetes health checks against `/health`.
Database connection configuration is supplied through a Kubernetes
Secret named `employee-db-secret`.

> Amazon RDS hosts the application database. The Kubernetes MySQL
> storage workload was also present in the cluster during deployment;
> confirm its current role before describing it as the production
> database.

### Why Kubernetes?

-   Manages containerized workloads.
-   Supports multiple application replicas.
-   Provides service-based communication.
-   Performs health checks and container restarts.
-   Supports rolling application updates.

## 8. AWS Infrastructure

### Amazon EC2

An Ubuntu EC2 instance hosts the K3s cluster and application workloads.

### Application Load Balancer

An internet-facing ALB listens on HTTP port `80`.

Listener rules route traffic to separate target groups: - Frontend
target group: EC2 instance port `30080`. - Backend target group: EC2
instance port `30500`, selected for `/api/*`.

Both target groups were verified as healthy during deployment.

### Amazon RDS for MySQL

The backend connects to a private RDS MySQL database. Configuration is
supplied through environment variables:

``` text
DB_HOST
DB_PORT
DB_USER
DB_PASSWORD
DB_NAME
```

Store sensitive values in Kubernetes Secrets or another secure
secret-management service. Never commit credentials, `.env` files,
private keys, or database passwords to GitHub.

### Security group approach

-   ALB security group permits inbound HTTP traffic on port `80`.
-   EC2 application ports are allowed from the ALB security group.
-   RDS MySQL port `3306` is allowed from the application EC2 security
    group.
-   RDS should not be publicly exposed.

## 9. Deployment and Update Workflow

The backend update process:

1.  Update Flask application code.
2.  Build a new Docker image.
3.  Push the image to Docker Hub.
4.  Update the Kubernetes Deployment to use the new image tag.
5.  Check Kubernetes rollout status.
6.  Verify the application through the ALB endpoint.

Example backend image commands:

``` bash
docker build -t hajiqureshi26/employee-backend1:v4 .
docker push hajiqureshi26/employee-backend1:v4
```

Update the backend deployment:

``` bash
sudo kubectl set image deployment/employee-backend \
  backend=hajiqureshi26/employee-backend1:v4 \
  -n employee-app
```

Check rollout status:

``` bash
sudo kubectl rollout status deployment/employee-backend -n employee-app
```

These commands describe the manual image build and deployment workflow
used for the update. They are not an automated CI/CD pipeline.

## 10. Verification

Deployment checks performed: - Frontend service responded through its
Kubernetes NodePort. - Backend health endpoint responded through its
Kubernetes NodePort. - Frontend and backend ALB target groups became
healthy. - ALB path-based routing was configured for `/api/*`. - Backend
health and employee API endpoints were verified through the ALB. -
Backend application connected to the RDS MySQL database.

Useful Kubernetes checks:

``` bash
sudo kubectl get pods -n employee-app
sudo kubectl get services -n employee-app
sudo kubectl get deployments -n employee-app
```

Backend health endpoint:

``` text
http://<ALB-DNS-NAME>/api/health
```

Employee API:

``` text
http://<ALB-DNS-NAME>/api/employees
```

Replace `<ALB-DNS-NAME>` with the current DNS name of your Application
Load Balancer.

## 11. Suggested Repository Structure

``` text
employee-management-devops/
│
├── frontend/
│   ├── src/
│   ├── public/
│   ├── Dockerfile
│   └── package.json
│
├── backend/
│   ├── app.py
│   ├── requirements.txt
│   ├── Dockerfile
│   └── .env.example
│
├── kubernetes/
│   ├── backend-deployment.yaml
│   ├── backend-service.yaml
│   ├── frontend-deployment.yaml
│   ├── frontend-service.yaml
│   └── secrets-example.yaml
│
├── screenshots/
├── .gitignore
└── README.md
```

Only include files that actually exist in your repository. Keep real
secret manifests and `.env` files out of source control. Use examples
with placeholder values instead.

## 12. Future Improvements

These are planned enhancements and should be marked complete only after
implementation and testing:

-   **Terraform:** Provision AWS infrastructure using Infrastructure as
    Code.
-   **GitHub Actions:** Automate testing, Docker image builds, and image
    publishing.
-   **Automated deployment:** Update Kubernetes workloads after a
    successful image build.
-   **Ansible:** Automate server configuration and application
    prerequisites.
-   **Argo CD:** Implement GitOps-based Kubernetes deployments.
-   **Prometheus and Grafana:** Add metrics collection and dashboards.
-   **HTTPS:** Configure TLS for secure application access.
-   **Logging:** Centralize application and infrastructure logs.

## 13. DevOps Concepts Demonstrated

-   Linux server administration.
-   Docker image creation and containerization.
-   Docker Hub image publishing.
-   Kubernetes Deployments, Services, replicas, and health checks.
-   K3s cluster operations.
-   AWS EC2 and security groups.
-   ALB listener rules and target groups.
-   Private RDS database connectivity.
-   REST API deployment and verification.
-   Manual image versioning and Kubernetes rollout updates.

## 14. Project Summary

This project combines application development, containerization,
orchestration, cloud infrastructure, networking, load balancing, and
database integration.

It demonstrates the deployment of a full-stack application on AWS with
separate frontend and backend workloads, a single public ALB entry
point, and a private managed MySQL database.

-   **Project:** Employee Management System --- End-to-End DevOps
    Deployment
-   **Backend image:** `hajiqureshi26/employee-backend1:v4`
-   **Kubernetes namespace:** `employee-app`
-   **Deployment status:** Frontend, backend, ALB routing, and API
    health checks verified.
