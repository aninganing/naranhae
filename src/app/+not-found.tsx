import { Redirect } from 'expo-router';

/** 없는 주소로 열어도 앱의 처음으로 보낸다. */
export default function NotFound() {
  return <Redirect href="/" />;
}
