import { Link, useSearchParams } from "react-router-dom";
import { dailyApi } from "../api/daily";
import { progressApi } from "../api/progress";
import { PageSkeleton, Skeleton } from "../components/Skeleton";
import PageHead from "../components/ui/PageHead";
import Tabs from "../components/ui/Tabs";
import { useAuth } from "../context/AuthContext";
import { useFreshProgress } from "../hooks/useFreshProgress";
import { useLoad } from "../hooks/useLoad";
import { todayKst } from "../lib/day";
import { MY_TABS, myTab, type MyTab } from "../lib/my";
import MyBadges from "./my/MyBadges";
import MyCourses from "./my/MyCourses";
import MyNotes from "./my/MyNotes";
import MyRecords from "./my/MyRecords";
import MyReview from "./my/MyReview";
import MySummary from "./my/MySummary";
import "../styles/my.css";

/** 내가 쌓은 것을 보는 화면. 요약, 배지, 과정, 다시 볼 것, 노트, 기록을 탭으로 나눈다. 탭은 주소의 ?tab= 에 남는다. */
export default function MyPage() {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const { summary, failed, refresh } = useFreshProgress();
  const [params, setParams] = useSearchParams();
  const tab = myTab(params.get("tab"));
  // 과정 진도는 요약과 과정 탭이 함께 쓴다. 탭을 오갈 때 다시 받지 않게 여기서 한 번 받는다.
  const daily = useLoad(userId, () => dailyApi.summary());
  const courses = useLoad(userId, () => progressApi.courses());
  const select = (next: MyTab) => setParams(next === "summary" ? {} : { tab: next }, { replace: true, preventScrollReset: true });
  // 오늘 것을 마쳤으면 결과를 보는 것은 곁가지라 단추를 가볍게 둔다. 받는 동안에는 자리를 잡아 둔다.
  const todayLink = daily.data?.completed ? <Link className="btn btn-secondary" to="/today">오늘 결과 보기</Link>
    : daily.data || daily.failed ? <Link className="btn btn-primary" to="/today">오늘의 학습 풀기</Link>
      : <Skeleton width={136} height={44} radius={10} />;

  return (
    <main className="page my-page">
      <PageHead
        title="내 학습"
        lead={`${user?.name ?? ""} 님이 쌓은 것과 다시 볼 것을 모았어요.`}
        actions={todayLink}
      />
      {!userId ? <PageSkeleton rows={4} label="내 학습을 불러오는 중이에요" /> : (
        <Tabs label="내 학습" tabs={MY_TABS} value={tab} onChange={select}>
          {tab === "summary" && <MySummary userId={userId} summary={summary} failed={failed} onRetry={() => void refresh()} courses={courses} today={todayKst()} />}
          {tab === "badges" && <MyBadges userId={userId} />}
          {tab === "courses" && <MyCourses userId={userId} courses={courses} />}
          {tab === "review" && <MyReview userId={userId} />}
          {tab === "notes" && <MyNotes userId={userId} />}
          {tab === "records" && <MyRecords userId={userId} />}
        </Tabs>
      )}
    </main>
  );
}
