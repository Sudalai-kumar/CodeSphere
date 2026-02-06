import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const recognizedColleges = [
  // IITs
  { name: 'Indian Institute of Technology Madras', domain: 'iitm.ac.in' },
  { name: 'Indian Institute of Technology Delhi', domain: 'iitd.ac.in' },
  { name: 'Indian Institute of Technology Bombay', domain: 'iitb.ac.in' },
  { name: 'Indian Institute of Technology Kanpur', domain: 'iitk.ac.in' },
  { name: 'Indian Institute of Technology Kharagpur', domain: 'iitkgp.ac.in' },
  { name: 'Indian Institute of Technology Roorkee', domain: 'iitr.ac.in' },
  { name: 'Indian Institute of Technology Guwahati', domain: 'iitg.ac.in' },
  { name: 'Indian Institute of Technology Hyderabad', domain: 'iith.ac.in' },
  { name: 'Indian Institute of Technology Indore', domain: 'iiti.ac.in' },
  { name: 'Indian Institute of Technology BHU Varanasi', domain: 'iitbhu.ac.in' },
  
  // NITs
  { name: 'National Institute of Technology Tiruchirappalli', domain: 'nitt.edu' },
  { name: 'National Institute of Technology Karnataka Surathkal', domain: 'nitk.ac.in' },
  { name: 'National Institute of Technology Warangal', domain: 'nitw.ac.in' },
  { name: 'National Institute of Technology Calicut', domain: 'nitc.ac.in' },
  { name: 'National Institute of Technology Rourkela', domain: 'nitrkl.ac.in' },
  
  // IIITs
  { name: 'International Institute of Information Technology Hyderabad', domain: 'iiit.ac.in' },
  { name: 'International Institute of Information Technology Bangalore', domain: 'iiitb.ac.in' },
  { name: 'Indraprastha Institute of Information Technology Delhi', domain: 'iiitd.ac.in' },
  { name: 'Indian Institute of Information Technology Allahabad', domain: 'iiita.ac.in' },
  
  // Anna University Affiliated Colleges
  { name: 'Madras Institute of Technology, Anna University', domain: 'mitindia.edu' },
  { name: 'College of Engineering Guindy, Anna University', domain: 'annauniv.edu' },
  { name: 'Alagappa College of Technology, Anna University', domain: 'annauniv.edu' },
  { name: 'PSG College of Technology', domain: 'psgtech.edu' },
  { name: 'SSN College of Engineering', domain: 'ssn.edu.in' },
  
  // Other Premier Institutes
  { name: 'Birla Institute of Technology and Science Pilani', domain: 'bits-pilani.ac.in' },
  { name: 'Birla Institute of Technology and Science Goa', domain: 'goa.bits-pilani.ac.in' },
  { name: 'Birla Institute of Technology and Science Hyderabad', domain: 'hyderabad.bits-pilani.ac.in' },
  { name: 'Delhi Technological University', domain: 'dtu.ac.in' },
  { name: 'Netaji Subhas University of Technology Delhi', domain: 'nsut.ac.in' },
  { name: 'RV College of Engineering', domain: 'rvce.edu.in' },
  { name: 'PES University', domain: 'pes.edu' },
  { name: 'Manipal Institute of Technology', domain: 'manipal.edu' },
  { name: 'Vellore Institute of Technology', domain: 'vit.ac.in' },
  { name: 'SRM Institute of Science and Technology', domain: 'srmist.edu.in' },
  { name: 'Amrita Vishwa Vidyapeetham', domain: 'amrita.edu' },
  { name: 'SASTRA Deemed University', domain: 'sastra.edu' },
  { name: 'Thiagarajar College of Engineering', domain: 'tce.edu' },
  
  // International (for reference)
  { name: 'Massachusetts Institute of Technology', domain: 'mit.edu' },
  { name: 'Stanford University', domain: 'stanford.edu' },
  { name: 'University of California Berkeley', domain: 'berkeley.edu' },
  { name: 'Carnegie Mellon University', domain: 'cmu.edu' },
  { name: 'Harvard University', domain: 'harvard.edu' },
];

async function seedColleges() {
  console.log('🌱 Seeding recognized colleges...\n');

  for (const college of recognizedColleges) {
    try {
      const existing = await prisma.college.findUnique({
        where: { name: college.name }
      });

      if (!existing) {
        await prisma.college.create({
          data: college
        });
        console.log(`✅ Added: ${college.name}`);
      } else {
        console.log(`⏭️  Skipped (exists): ${college.name}`);
      }
    } catch (error) {
      console.error(`❌ Failed to add ${college.name}:`, error);
    }
  }

  const totalColleges = await prisma.college.count();
  console.log(`\n🎓 Total colleges in database: ${totalColleges}`);
}

seedColleges()
  .catch((e) => {
    console.error('Error seeding colleges:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
