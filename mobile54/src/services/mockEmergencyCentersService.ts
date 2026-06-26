export type EmergencyCenter = {
  name: string;
  status: string;
  contactNumber: string;
};

export async function getMockEmergencyCenters(): Promise<EmergencyCenter[]> {
  await delay(500);

  return [
    {
      name: 'مركز طوارئ عمّان',
      status: 'متاح',
      contactNumber: '911',
    },
    {
      name: 'مركز طوارئ الزرقاء',
      status: 'متاح',
      contactNumber: '911',
    },
    {
      name: 'مركز طوارئ إربد',
      status: 'متاح',
      contactNumber: '911',
    },
  ];
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
