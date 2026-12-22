# Documenso Deployment

This directory contains the necessary files for deploying Documenso using Docker and Docker Compose.

## Structure

- `Dockerfile`: The multi-stage Dockerfile for building the Documenso application image.
- `start.sh`: The entrypoint script used by the Docker image.
- `compose/compose.yml`: A unified Docker Compose file for deploying the application. It relies entirely on environment variables for configuration.
- `compose/testing/`: Configuration for the testing environment.

## Deployment

The deployment process is designed to be environment-agnostic, controlled via environment variables.

### Prerequisites

- Docker
- Docker Compose

### Using Docker Compose

To deploy Documenso, you need to provide an environment file (e.g., `.env.production`, `.env.staging`) and run the compose command pointing to the unified configuration.

1.  **Prepare your environment file:**
    Create a `.env` file (or use a specific one like `.env.production`) with the required variables. Refer to the main `.env.example` in the project root or the table below for required variables.

    Key variables include:
    - `DOCKER_TAG`: The tag of the image to deploy (defaults to `latest`).
    - `PORT`: Port to expose (default `3002`).
    - Database credentials (`NEXT_PRIVATE_DATABASE_URL`, etc.).
    - SMTP configuration.
    - Encryption keys.

2.  **Run the application:**

    ```bash
    # Example for production
    docker compose -f deployment/compose/compose.yml --env-file .env.production up -d
    ```

### Jenkins Pipeline

A `Jenkinsfile` is provided in the `deployment/` directory to automate the build and deployment process.

- **Build Stage:** Builds the Docker image from `deployment/Dockerfile`.
- **Deploy Stage:** Detects the branch (`development`, `staging`, `main`) and deploys using the corresponding environment file (`.env.development`, `.env.staging`, `.env.production`).

## Environment Variables

Ensure the following environment variables are set in your `.env` file:

| Variable                                | Description                                                            |
| :-------------------------------------- | :--------------------------------------------------------------------- |
| `DOCKER_TAG`                            | The image tag to deploy (e.g., `latest`, `main-a1b2c3d`).              |
| `PORT`                                  | Application port (default: 3002).                                      |
| `NEXTAUTH_SECRET`                       | Secret for NextAuth.                                                   |
| `NEXT_PRIVATE_ENCRYPTION_KEY`           | Primary encryption key (32 chars).                                     |
| `NEXT_PRIVATE_ENCRYPTION_SECONDARY_KEY` | Secondary encryption key (32 chars).                                   |
| `NEXT_PUBLIC_WEBAPP_URL`                | Public URL of the app.                                                 |
| `NEXT_PRIVATE_DATABASE_URL`             | Database connection string.                                            |
| `NEXT_PRIVATE_EMAIL_TRANSPORT`          | `resend` (default, production) or `smtp` (Mailpit, non-production).    |
| `RESEND_EMAIL_API_KEY`                  | Resend API key. Required when the transport is `resend`.               |
| `RESEND_EMAIL_FROM`                     | Sender, e.g. `Caring Data <notifications@caringdata.com>`.             |
| `NEXT_PRIVATE_SMTP_HOST`                | SMTP host when the transport is `smtp` (e.g. `127.0.0.1` for Mailpit). |
| `NEXT_PRIVATE_SMTP_PORT`                | SMTP port (default `1025`, Mailpit's SMTP port).                       |
| `NEXT_PRIVATE_SMTP_USERNAME`            | SMTP username. Leave empty when the server needs no login (Mailpit).   |
| `NEXT_PRIVATE_SMTP_PASSWORD`            | SMTP password. Leave empty when the server needs no login (Mailpit).   |

### Email per environment

| Environment           | Branch                   | `.env` email settings                                                                                  |
| :-------------------- | :----------------------- | :----------------------------------------------------------------------------------------------------- |
| Production            | `main`                   | Leave `NEXT_PRIVATE_EMAIL_TRANSPORT` unset (or `resend`). Real emails.                                 |
| Staging / Development | `staging`, `development` | `NEXT_PRIVATE_EMAIL_TRANSPORT=smtp`, `NEXT_PRIVATE_SMTP_HOST=mailpit`, `NEXT_PRIVATE_SMTP_PORT=1025`   |
| Local                 | -                        | `NEXT_PRIVATE_EMAIL_TRANSPORT=smtp`, `NEXT_PRIVATE_SMTP_HOST=127.0.0.1`, `NEXT_PRIVATE_SMTP_PORT=1025` |

Mailpit receives emails on port `1025` (SMTP) and shows them in its web inbox on port `8025`.

On the staging and development servers Mailpit runs in its own compose project and only publishes
SMTP on the server's `127.0.0.1`, so the app cannot reach it through the host. For those environments
the `Jenkinsfile` sets `COMPOSE_FILE=compose.yml:compose.mailpit.yml`, which also joins the app
containers to the `mailpit_default` network so `mailpit:1025` resolves. Production uses `compose.yml`
only. If `mailpit_default` does not exist on a non-production server, the deploy fails at start.

_Refer to the project's `.env.example` for a complete list of supported variables._
