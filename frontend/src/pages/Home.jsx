import HeroSlider from "../components/HeroSlider";
import CallToAction from "../components/CallToAction";
import Stats from "../components/Stats";
import Departments from "../components/Departments";
import Doctors from "../components/Doctors";
import { HowItWorks, WhyChooseUs } from "../components/HomeSections";
import useDepartments from "../hooks/useDepartments";
import useDoctors from "../hooks/useDoctors";

export default function Home() {
  const doctorResource = useDoctors();
  const departmentResource = useDepartments();

  return (
    <>
      <HeroSlider />
      <Stats
        doctorCount={doctorResource.doctors.length}
        departmentCount={departmentResource.departments.length}
        loading={doctorResource.loading || departmentResource.loading || Boolean(doctorResource.error || departmentResource.error)}
      />
      <Departments
        departments={departmentResource.departments}
        loading={departmentResource.loading}
        error={departmentResource.error}
        onRetry={departmentResource.reload}
      />
      <Doctors
        doctors={doctorResource.doctors}
        loading={doctorResource.loading}
        error={doctorResource.error}
        onRetry={doctorResource.reload}
      />
      <WhyChooseUs />
      <HowItWorks />
      <CallToAction />
    </>
  );
}
