import { RequestHandler } from "express";
import * as fs from 'fs';
import * as path from 'path';
import { Employee, CreateEmployeeData, createEmployee, generateFullName } from '../../shared/types/employee';

const EMPLOYEES_FILE = path.join(process.cwd(), 'data', 'employees.json');

// Helper function to read employees from file
const readEmployeesFromFile = (): Employee[] => {
  try {
    if (fs.existsSync(EMPLOYEES_FILE)) {
      const fileContent = fs.readFileSync(EMPLOYEES_FILE, 'utf8');
      return JSON.parse(fileContent);
    }
  } catch (error) {
    console.error('Error reading employees file:', error);
  }
  return [];
};

// Helper function to write employees to file
const writeEmployeesToFile = (employees: Employee[]): void => {
  try {
    const dataDir = path.dirname(EMPLOYEES_FILE);
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    fs.writeFileSync(EMPLOYEES_FILE, JSON.stringify(employees, null, 2));
  } catch (error) {
    console.error('Error writing employees file:', error);
    throw error;
  }
};

// GET /api/employees - Get all employees (optionally filtered by workspace)
export const getEmployees: RequestHandler = async (req, res) => {
  try {
    const { workspaceId } = req.query;
    
    let employees = readEmployeesFromFile();
    
    // Filter by workspace if provided
    if (workspaceId && typeof workspaceId === 'string') {
      employees = employees.filter(emp => emp.workspaceId === workspaceId);
    }
    
    res.json({
      success: true,
      employees: employees,
      count: employees.length
    });
  } catch (error) {
    console.error('Error fetching employees:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch employees'
    });
  }
};

// GET /api/employees/:id - Get employee by ID
export const getEmployeeById: RequestHandler = async (req, res) => {
  try {
    const { id } = req.params;
    const employees = readEmployeesFromFile();
    
    const employee = employees.find(emp => emp.id === id);
    
    if (!employee) {
      return res.status(404).json({
        success: false,
        error: 'Employee not found'
      });
    }
    
    res.json({
      success: true,
      employee: employee
    });
  } catch (error) {
    console.error('Error fetching employee:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch employee'
    });
  }
};

// POST /api/employees - Create new employee
export const createNewEmployee: RequestHandler = async (req, res) => {
  try {
    const employeeData: CreateEmployeeData & { createdBy: string } = req.body;
    
    // Validate required fields
    if (!employeeData.firstName || !employeeData.lastName || !employeeData.email || !employeeData.workspaceId) {
      return res.status(400).json({
        success: false,
        error: 'First name, last name, email, and workspace ID are required'
      });
    }
    
    const employees = readEmployeesFromFile();
    
    // Check for duplicate email
    const existingEmployee = employees.find(emp => 
      emp.email.toLowerCase() === employeeData.email.toLowerCase() && 
      emp.workspaceId === employeeData.workspaceId
    );
    
    if (existingEmployee) {
      return res.status(400).json({
        success: false,
        error: 'An employee with this email already exists in this workspace'
      });
    }
    
    // Create new employee
    const newEmployee = createEmployee(employeeData, employeeData.createdBy);
    
    // Add to employees array
    employees.push(newEmployee);
    
    // Save to file
    writeEmployeesToFile(employees);
    
    res.status(201).json({
      success: true,
      employee: newEmployee
    });
  } catch (error) {
    console.error('Error creating employee:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create employee'
    });
  }
};

// PUT /api/employees/:id - Update employee
export const updateEmployee: RequestHandler = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    
    const employees = readEmployeesFromFile();
    const employeeIndex = employees.findIndex(emp => emp.id === id);
    
    if (employeeIndex === -1) {
      return res.status(404).json({
        success: false,
        error: 'Employee not found'
      });
    }
    
    // Check for email conflicts if email is being updated
    if (updates.email) {
      const existingEmployee = employees.find(emp => 
        emp.email.toLowerCase() === updates.email.toLowerCase() && 
        emp.workspaceId === employees[employeeIndex].workspaceId &&
        emp.id !== id
      );
      
      if (existingEmployee) {
        return res.status(400).json({
          success: false,
          error: 'An employee with this email already exists in this workspace'
        });
      }
    }
    
    // Update employee
    const updatedEmployee = {
      ...employees[employeeIndex],
      ...updates,
      updatedAt: new Date().toISOString()
    };
    
    // Update full name if first or last name changed
    if (updates.firstName || updates.lastName) {
      updatedEmployee.fullName = generateFullName(
        updatedEmployee.firstName, 
        updatedEmployee.lastName
      );
    }
    
    employees[employeeIndex] = updatedEmployee;
    
    // Save to file
    writeEmployeesToFile(employees);
    
    res.json({
      success: true,
      employee: updatedEmployee
    });
  } catch (error) {
    console.error('Error updating employee:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update employee'
    });
  }
};

// DELETE /api/employees/:id - Delete employee (hard delete - use deactivate instead for soft delete)
export const deleteEmployee: RequestHandler = async (req, res) => {
  try {
    const { id } = req.params;
    
    const employees = readEmployeesFromFile();
    const employeeIndex = employees.findIndex(emp => emp.id === id);
    
    if (employeeIndex === -1) {
      return res.status(404).json({
        success: false,
        error: 'Employee not found'
      });
    }
    
    // Remove employee
    const deletedEmployee = employees.splice(employeeIndex, 1)[0];
    
    // Save to file
    writeEmployeesToFile(employees);
    
    res.json({
      success: true,
      message: 'Employee deleted successfully',
      employee: deletedEmployee
    });
  } catch (error) {
    console.error('Error deleting employee:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete employee'
    });
  }
};

// POST /api/employees/:id/deactivate - Deactivate employee (soft delete)
export const deactivateEmployee: RequestHandler = async (req, res) => {
  try {
    const { id } = req.params;
    
    const employees = readEmployeesFromFile();
    const employeeIndex = employees.findIndex(emp => emp.id === id);
    
    if (employeeIndex === -1) {
      return res.status(404).json({
        success: false,
        error: 'Employee not found'
      });
    }
    
    // Deactivate employee
    employees[employeeIndex] = {
      ...employees[employeeIndex],
      active: false,
      updatedAt: new Date().toISOString()
    };
    
    // Save to file
    writeEmployeesToFile(employees);
    
    res.json({
      success: true,
      employee: employees[employeeIndex]
    });
  } catch (error) {
    console.error('Error deactivating employee:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to deactivate employee'
    });
  }
};

// POST /api/employees/:id/reactivate - Reactivate employee
export const reactivateEmployee: RequestHandler = async (req, res) => {
  try {
    const { id } = req.params;
    
    const employees = readEmployeesFromFile();
    const employeeIndex = employees.findIndex(emp => emp.id === id);
    
    if (employeeIndex === -1) {
      return res.status(404).json({
        success: false,
        error: 'Employee not found'
      });
    }
    
    // Reactivate employee
    employees[employeeIndex] = {
      ...employees[employeeIndex],
      active: true,
      updatedAt: new Date().toISOString()
    };
    
    // Save to file
    writeEmployeesToFile(employees);
    
    res.json({
      success: true,
      employee: employees[employeeIndex]
    });
  } catch (error) {
    console.error('Error reactivating employee:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to reactivate employee'
    });
  }
};
