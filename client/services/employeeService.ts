// Employee service for managing employee data
import { Employee, CreateEmployeeData, createEmployee } from '../../shared/types/employee';

class EmployeeService {
  private baseUrl = '/api/employees';

  /**
   * Get all employees for the current workspace
   */
  async getEmployees(workspaceId?: string): Promise<Employee[]> {
    try {
      const params = new URLSearchParams();
      if (workspaceId) {
        params.append('workspaceId', workspaceId);
      }

      const response = await fetch(`${this.baseUrl}?${params}`);
      if (!response.ok) {
        throw new Error(`Failed to fetch employees: ${response.statusText}`);
      }

      const data = await response.json();
      return data.employees || [];
    } catch (error) {
      console.error('Error fetching employees:', error);
      return [];
    }
  }

  /**
   * Get active employees only (for dropdowns)
   */
  async getActiveEmployees(workspaceId?: string): Promise<Employee[]> {
    const employees = await this.getEmployees(workspaceId);
    return employees.filter(emp => emp.active);
  }

  /**
   * Get employee by ID
   */
  async getEmployeeById(id: string): Promise<Employee | null> {
    try {
      const response = await fetch(`${this.baseUrl}/${id}`);
      if (!response.ok) {
        if (response.status === 404) {
          return null;
        }
        throw new Error(`Failed to fetch employee: ${response.statusText}`);
      }

      const data = await response.json();
      return data.employee || null;
    } catch (error) {
      console.error('Error fetching employee:', error);
      return null;
    }
  }

  /**
   * Get employee by email (useful for matching logged-in user)
   */
  async getEmployeeByEmail(email: string, workspaceId?: string): Promise<Employee | null> {
    const employees = await this.getEmployees(workspaceId);
    return employees.find(emp => emp.email.toLowerCase() === email.toLowerCase()) || null;
  }

  /**
   * Create a new employee
   */
  async createEmployee(employeeData: CreateEmployeeData, createdBy: string): Promise<Employee | null> {
    try {
      const response = await fetch(this.baseUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...employeeData,
          createdBy
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to create employee: ${response.statusText}`);
      }

      const data = await response.json();
      return data.employee || null;
    } catch (error) {
      console.error('Error creating employee:', error);
      return null;
    }
  }

  /**
   * Update an employee
   */
  async updateEmployee(id: string, updates: Partial<Employee>): Promise<Employee | null> {
    try {
      const response = await fetch(`${this.baseUrl}/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...updates,
          updatedAt: new Date().toISOString()
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to update employee: ${response.statusText}`);
      }

      const data = await response.json();
      return data.employee || null;
    } catch (error) {
      console.error('Error updating employee:', error);
      return null;
    }
  }

  /**
   * Deactivate an employee (soft delete)
   */
  async deactivateEmployee(id: string): Promise<boolean> {
    try {
      const result = await this.updateEmployee(id, { active: false });
      return result !== null;
    } catch (error) {
      console.error('Error deactivating employee:', error);
      return false;
    }
  }

  /**
   * Reactivate an employee
   */
  async reactivateEmployee(id: string): Promise<boolean> {
    try {
      const result = await this.updateEmployee(id, { active: true });
      return result !== null;
    } catch (error) {
      console.error('Error reactivating employee:', error);
      return false;
    }
  }
}

// Export singleton instance
export const employeeService = new EmployeeService();

// Export types for convenience
export type { Employee, CreateEmployeeData };
