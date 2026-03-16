import ProtectedRoute from "@/components/ProtectedRoute";
import SolarDesignCalculator from "./SolarDesignCalculator";

const Index = () => {
  return (
    <ProtectedRoute>
      <SolarDesignCalculator />
    </ProtectedRoute>
  );
};

export default Index;
