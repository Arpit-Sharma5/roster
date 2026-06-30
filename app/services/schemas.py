from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any


class Experience(BaseModel):
    company: Optional[str] = Field(None, description="Name of the company")
    role: Optional[str] = Field(None, description="Job title or role")
    duration: Optional[str] = Field(None, description="Duration of the employment")
    description: Optional[str] = Field(None, description="Description of the role and responsibilities")


class Education(BaseModel):
    institution: Optional[str] = Field(None, description="Name of the educational institution")
    degree: Optional[str] = Field(None, description="Degree or qualification obtained")
    duration: Optional[str] = Field(None, description="Duration of the education")


class Project(BaseModel):
    name: Optional[str] = Field(None, description="Name of the project")
    description: Optional[str] = Field(None, description="Description of the project")


class ResumeSchema(BaseModel):
    candidate_name: Optional[str] = Field(None, description="Full name of the candidate")
    contact_information: Optional[Dict[str, Any]] = Field(None, description="Contact details like email, phone, links")
    summary: Optional[str] = Field(None, description="Professional summary or objective")
    skills: Optional[List[str]] = Field(default_factory=list, description="List of skills mentioned")
    experience: Optional[List[Experience]] = Field(default_factory=list, description="Work experience details")
    education: Optional[List[Education]] = Field(default_factory=list, description="Education details")
    projects: Optional[List[Project]] = Field(default_factory=list, description="Projects mentioned")
    certifications: Optional[List[str]] = Field(default_factory=list, description="List of certifications")
    achievements: Optional[List[str]] = Field(default_factory=list, description="Key achievements or awards")
