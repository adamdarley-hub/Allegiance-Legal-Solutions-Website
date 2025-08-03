import { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../../components/ui/tabs";
import { Building2, Scale } from "lucide-react";
import WorkspaceCourts from "./WorkspaceCourts";
import WorkspaceCases from "./WorkspaceCases";

const WorkspaceCourtsContainer = () => {
  const location = useLocation();
  const navigate = useNavigate();
  
  // Determine active tab based on current path
  const getActiveTab = () => {
    if (location.pathname === "/workspace/cases") {
      return "cases";
    }
    return "courts";
  };

  const [activeTab, setActiveTab] = useState(getActiveTab());

  // Update tab when location changes
  useEffect(() => {
    setActiveTab(getActiveTab());
  }, [location.pathname]);

  // Handle tab change
  const handleTabChange = (value: string) => {
    setActiveTab(value);
    if (value === "courts") {
      navigate("/workspace/courts");
    } else if (value === "cases") {
      navigate("/workspace/cases");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Courts & Cases</h2>
        <p className="text-muted-foreground">Manage courts and court cases</p>
      </div>
      
      <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
        <TabsList className="grid w-full grid-cols-2 lg:w-[400px]">
          <TabsTrigger value="courts" className="flex items-center gap-2">
            <Building2 className="h-4 w-4" />
            Courts
          </TabsTrigger>
          <TabsTrigger value="cases" className="flex items-center gap-2">
            <Scale className="h-4 w-4" />
            Court Cases
          </TabsTrigger>
        </TabsList>
        
        <TabsContent value="courts" className="mt-6">
          <WorkspaceCourts />
        </TabsContent>
        
        <TabsContent value="cases" className="mt-6">
          <WorkspaceCases />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default WorkspaceCourtsContainer;
