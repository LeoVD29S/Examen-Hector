# SIG-Hospital

Sistema Integral de Gestión y Análisis Hospitalario — React + TypeScript + Vite

Frontend en **AWS Amplify**, API en **AWS Lambda**, datos en **Amazon RDS PostgreSQL**.

> Nota: AWS ya no ofrece `db.t2.micro` para PostgreSQL/MySQL en `us-east-1`. Se usa **`db.t3.micro`**, el equivalente actual (1 vCPU, 1 GB, elegible para capa gratuita).

## Módulos

1. Pacientes
2. Médicos
3. Citas
4. Consultas
5. Diagnósticos
6. Tratamientos
7. Hospitalización
8. Reportes & IA

## Credenciales demo

| Rol | Email | Contraseña |
|-----|-------|------------|
| Administrador | admin@sig-hospital.mx | admin123 |
| Médico | medico@sig-hospital.mx | medico123 |
| Recepción | recepcion@sig-hospital.mx | recep123 |
| Enfermería | enfermeria@sig-hospital.mx | enfer123 |
| Analista | analista@sig-hospital.mx | analista123 |

## Ejecutar localmente

```bash
npm install
npm run dev
```

Sin `VITE_API_URL` los datos se guardan en `localStorage`. Con la API, también se sincronizan a RDS.
