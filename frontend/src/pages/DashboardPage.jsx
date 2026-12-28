
import React from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { useEffect, useState } from "react";
import TeamList from "../components/TeamList";


import DashboardHero from "../components/DashboardHero";

function DashboardPage() {
  return (
    <div className="p-6 md:p-8 space-y-6">
      <DashboardHero />
      <TeamList />
    </div>
    
  );
}

export default DashboardPage;