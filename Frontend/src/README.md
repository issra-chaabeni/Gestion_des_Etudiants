# EduManager Frontend

React + Vite school management interface. The application communicates with the backend through SOAP 1.2; it does not use REST or browser storage for application data or login sessions.

From the `Frontend/` directory:

~~~powershell
Copy-Item .env.example .env
npm install
npm run dev
~~~

Set `VITE_SOAP_URL=http://localhost:3000/soap` in `.env` when using the local backend. The backend WSDL is at `http://localhost:3000/soap?wsdl`.
