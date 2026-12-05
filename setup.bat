@echo off
e:
cd e:\code\library-management\server
npm init -y
npm install express mongoose dotenv cors bcryptjs jsonwebtoken zod
npm install -D nodemon
echo Done!
